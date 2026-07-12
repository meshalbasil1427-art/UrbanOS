"""Municipal Decision Support Layer service."""

from __future__ import annotations

import re
from datetime import date, datetime
from itertools import combinations

import networkx as nx

from app.core import decision_config as cfg
from app.core.config import resolve_reference_date
from app.graph.constants import EDGE_LOCATED_ON
from app.graph.exceptions import UIIProjectNoAffectedRoadsError, UOIPairGatedOutError
from app.graph.ids import project_node_id, road_node_id
from app.graph.read_safety import read_only_graph
from app.graph.store import GraphStore
from app.schemas.decision import (
    CoordinationDecisionInsight,
    DecisionFlag,
    DecisionOverviewResponse,
    ProjectDecisionInsight,
    RoadDecisionInsight,
)
from app.schemas.uii import UIIResult
from app.schemas.uri import URIResult
from app.schemas.uoi import UOIPairResult
from app.services.graph_query import GraphQueryService
from app.services.uii_calculation_service import UIICalculationService
from app.services.uoi_calculation_service import UOICalculationService
from app.services.uri_calculation_service import URICalculationService


class DecisionSupportService:
    """Applies deterministic review rules to existing URI/UII/UOI outputs."""

    def __init__(
        self,
        graph_query_service: GraphQueryService,
        uri_calculation_service: URICalculationService,
        uii_calculation_service: UIICalculationService,
        uoi_calculation_service: UOICalculationService,
        graph_store: GraphStore,
    ) -> None:
        self._graph_query = graph_query_service
        self._uri_service = uri_calculation_service
        self._uii_service = uii_calculation_service
        self._uoi_service = uoi_calculation_service
        self._graph_store = graph_store

    def get_project_decision_insight(
        self,
        project_id: str,
        reference_date: date | None = None,
        graph_snapshot: nx.MultiDiGraph | None = None,
    ) -> ProjectDecisionInsight:
        """Return municipal review flags for one infrastructure project."""
        graph = graph_snapshot or self._graph_store.get_active_graph()
        with read_only_graph(graph, "DecisionSupportService.get_project_decision_insight"):
            ref_date = resolve_reference_date(reference_date)
            calculated_at = datetime.now()
            uii_result = self._uii_service.calculate_uii_for_project(
                project_id, reference_date=ref_date, graph_snapshot=graph
            )
            road_uri_scores = self._uri_scores_for_roads(
                uii_result.affected_road_ids, ref_date, graph
            )
            elevated_flags = self._collect_project_elevated_flags(uii_result, road_uri_scores)
            flags = elevated_flags or [self._build_normal_monitoring_flag("project")]
            primary_flag = self._select_primary_flag(flags)
            explanation_notes = self._build_project_explanation_notes(
                project_id, flags, primary_flag, uii_result
            )
            self._validate_generated_language(
                [flag.explanation for flag in flags] + explanation_notes
            )
            return ProjectDecisionInsight(
                project_id=project_id,
                flags=flags,
                primary_flag=primary_flag,
                uii_score=uii_result.final_score,
                uii_band=uii_result.band,
                affected_roads_summary=list(uii_result.affected_road_ids),
                explanation_notes=explanation_notes,
                calculated_at=calculated_at,
            )

    def get_road_decision_insight(
        self,
        road_id: str,
        reference_date: date | None = None,
        graph_snapshot: nx.MultiDiGraph | None = None,
    ) -> RoadDecisionInsight:
        """Return municipal review flags for one road segment."""
        graph = graph_snapshot or self._graph_store.get_active_graph()
        with read_only_graph(graph, "DecisionSupportService.get_road_decision_insight"):
            ref_date = resolve_reference_date(reference_date)
            calculated_at = datetime.now()
            uri_result = self._uri_service.calculate_uri_for_road(
                road_id, reference_date=ref_date, graph_snapshot=graph
            )
            connected_project_count = self._count_connected_projects(road_id, graph)
            elevated_flags = [
                flag
                for flag in [
                    self._build_monitoring_priority_flag(
                        road_id, uri_result, connected_project_count
                    )
                ]
                if flag.triggered
            ]
            flags = elevated_flags or [self._build_normal_monitoring_flag("road")]
            primary_flag = self._select_primary_flag(flags)
            explanation_notes = self._build_road_explanation_notes(
                road_id, flags, primary_flag, uri_result, connected_project_count
            )
            self._validate_generated_language(
                [flag.explanation for flag in flags] + explanation_notes
            )
            return RoadDecisionInsight(
                road_id=road_id,
                flags=flags,
                primary_flag=primary_flag,
                uri_score=uri_result.final_score,
                uri_band=uri_result.band,
                connected_project_count=connected_project_count,
                explanation_notes=explanation_notes,
                calculated_at=calculated_at,
            )

    def get_coordination_decision_insight(
        self,
        project_a: str,
        project_b: str,
        reference_date: date | None = None,
        graph_snapshot: nx.MultiDiGraph | None = None,
    ) -> CoordinationDecisionInsight:
        """Return municipal review flags for one project pair."""
        graph = graph_snapshot or self._graph_store.get_active_graph()
        with read_only_graph(
            graph, "DecisionSupportService.get_coordination_decision_insight"
        ):
            ref_date = resolve_reference_date(reference_date)
            calculated_at = datetime.now()
            uoi_result = self._uoi_service.calculate_uoi_pair(
                project_a, project_b, reference_date=ref_date, graph_snapshot=graph
            )
            elevated_flags = [
                flag
                for flag in [self._build_coordination_review_flag(uoi_result)]
                if flag.triggered
            ]
            flags = elevated_flags or [self._build_normal_monitoring_flag("coordination")]
            primary_flag = self._select_primary_flag(flags)
            explanation_notes = self._build_coordination_explanation_notes(
                uoi_result, flags, primary_flag
            )
            self._validate_generated_language(
                [flag.explanation for flag in flags] + explanation_notes
            )
            return CoordinationDecisionInsight(
                project_id_a=uoi_result.project_id_a,
                project_id_b=uoi_result.project_id_b,
                flags=flags,
                primary_flag=primary_flag,
                uoi_score=uoi_result.final_score,
                uoi_band=uoi_result.band,
                explanation_notes=explanation_notes,
                calculated_at=calculated_at,
            )

    def get_decision_overview(
        self,
        reference_date: date | None = None,
        graph_snapshot: nx.MultiDiGraph | None = None,
    ) -> DecisionOverviewResponse:
        """Return municipal review flags across projects, roads, and coordination pairs."""
        graph_snapshot = graph_snapshot or self._graph_store.get_active_graph()
        with read_only_graph(graph_snapshot, "DecisionSupportService.get_decision_overview"):
            ref_date = resolve_reference_date(reference_date)
            calculated_at = datetime.now()

            project_insights: list[ProjectDecisionInsight] = []
            for project_id in self._list_project_ids(graph_snapshot):
                try:
                    project_insights.append(
                        self.get_project_decision_insight(
                            project_id,
                            reference_date=ref_date,
                            graph_snapshot=graph_snapshot,
                        )
                    )
                except UIIProjectNoAffectedRoadsError:
                    continue

            road_insights: list[RoadDecisionInsight] = []
            for road_id in self._list_road_ids(graph_snapshot):
                road_insights.append(
                    self.get_road_decision_insight(
                        road_id,
                        reference_date=ref_date,
                        graph_snapshot=graph_snapshot,
                    )
                )

            coordination_insights: list[CoordinationDecisionInsight] = []
            project_ids = self._list_project_ids(graph_snapshot)
            for project_a, project_b in combinations(project_ids, 2):
                try:
                    uoi_result = self._uoi_service.calculate_uoi_pair(
                        project_a,
                        project_b,
                        reference_date=ref_date,
                        graph_snapshot=graph_snapshot,
                    )
                except UOIPairGatedOutError:
                    continue
                if uoi_result.final_score < cfg.STRONG_COORDINATION_UOI_THRESHOLD:
                    continue
                coordination_insights.append(
                    self._coordination_insight_from_uoi_result(
                        uoi_result, calculated_at=calculated_at
                    )
                )

            project_insights.sort(
                key=lambda item: (
                    cfg.PRIMARY_FLAG_PRIORITY_ORDER.index(item.primary_flag),
                    -item.uii_score,
                    item.project_id,
                )
            )
            road_insights.sort(
                key=lambda item: (
                    cfg.PRIMARY_FLAG_PRIORITY_ORDER.index(item.primary_flag),
                    -item.uri_score,
                    item.road_id,
                )
            )
            coordination_insights.sort(
                key=lambda item: (
                    cfg.PRIMARY_FLAG_PRIORITY_ORDER.index(item.primary_flag),
                    -item.uoi_score,
                    item.project_id_a,
                    item.project_id_b,
                )
            )

            flag_counts = self._count_flags(
                project_insights, road_insights, coordination_insights
            )
            return DecisionOverviewResponse(
                project_insights=project_insights,
                road_insights=road_insights,
                coordination_insights=coordination_insights,
                flag_counts=flag_counts,
                calculated_at=calculated_at,
            )

    def _collect_project_elevated_flags(
        self,
        uii_result: UIIResult,
        road_uri_scores: dict[str, int],
    ) -> list[DecisionFlag]:
        flags: list[DecisionFlag] = []
        fragile = self._build_fragile_road_impact_flag(
            uii_result.affected_road_ids, road_uri_scores
        )
        if fragile.triggered:
            flags.append(fragile)
        traffic = self._build_traffic_management_review_flag(uii_result)
        if traffic.triggered:
            flags.append(traffic)
        public_comm = self._build_public_communication_priority_flag(uii_result)
        if public_comm.triggered:
            flags.append(public_comm)
        return flags

    def _coordination_insight_from_uoi_result(
        self,
        uoi_result: UOIPairResult,
        calculated_at: datetime,
    ) -> CoordinationDecisionInsight:
        flags = [self._build_coordination_review_flag(uoi_result)]
        primary_flag = self._select_primary_flag(flags)
        explanation_notes = self._build_coordination_explanation_notes(
            uoi_result, flags, primary_flag
        )
        self._validate_generated_language(
            [flag.explanation for flag in flags] + explanation_notes
        )
        return CoordinationDecisionInsight(
            project_id_a=uoi_result.project_id_a,
            project_id_b=uoi_result.project_id_b,
            flags=flags,
            primary_flag=primary_flag,
            uoi_score=uoi_result.final_score,
            uoi_band=uoi_result.band,
            explanation_notes=explanation_notes,
            calculated_at=calculated_at,
        )

    def _build_fragile_road_impact_flag(
        self,
        affected_road_ids: list[str],
        road_uri_scores: dict[str, int],
    ) -> DecisionFlag:
        if not affected_road_ids:
            return DecisionFlag(
                flag_type="FragileRoadImpactFlag",
                triggered=False,
                explanation="No affected roads were identified for fragile-road review.",
            )

        lowest_road = min(
            affected_road_ids,
            key=lambda road_id: road_uri_scores.get(road_id, 100),
        )
        lowest_uri = float(road_uri_scores[lowest_road])
        triggered = lowest_uri < cfg.FRAGILE_ROAD_URI_THRESHOLD
        explanation = (
            f"This project affects road {lowest_road} with reliability score "
            f"{int(lowest_uri)}, below the review threshold "
            f"{int(cfg.FRAGILE_ROAD_URI_THRESHOLD)}."
            if triggered
            else (
                f"Affected road reliability scores meet or exceed the review threshold "
                f"{int(cfg.FRAGILE_ROAD_URI_THRESHOLD)}."
            )
        )
        return DecisionFlag(
            flag_type="FragileRoadImpactFlag",
            triggered=triggered,
            explanation=explanation,
            source_index="URI" if triggered else None,
            source_value=lowest_uri if triggered else None,
            threshold_used=float(cfg.FRAGILE_ROAD_URI_THRESHOLD) if triggered else None,
            supporting_evidence={"lowest_affected_road_id": lowest_road} if triggered else {},
        )

    def _build_traffic_management_review_flag(self, uii_result: UIIResult) -> DecisionFlag:
        uii_score = float(uii_result.final_score)
        triggered = uii_score >= cfg.HIGH_DISRUPTION_UII_THRESHOLD
        explanation = (
            f"This project has impact score {uii_result.final_score}, meeting the traffic "
            f"management review threshold {int(cfg.HIGH_DISRUPTION_UII_THRESHOLD)}."
            if triggered
            else (
                f"Project impact score {uii_result.final_score} is below the traffic "
                f"management review threshold {int(cfg.HIGH_DISRUPTION_UII_THRESHOLD)}."
            )
        )
        return DecisionFlag(
            flag_type="TrafficManagementReviewFlag",
            triggered=triggered,
            explanation=explanation,
            source_index="UII" if triggered else None,
            source_value=uii_score if triggered else None,
            threshold_used=float(cfg.HIGH_DISRUPTION_UII_THRESHOLD) if triggered else None,
        )

    def _build_public_communication_priority_flag(
        self, uii_result: UIIResult
    ) -> DecisionFlag:
        uii_score = float(uii_result.final_score)
        if uii_score < cfg.HIGH_DISRUPTION_UII_THRESHOLD:
            return DecisionFlag(
                flag_type="PublicCommunicationPriorityFlag",
                triggered=False,
                explanation=(
                    "Public communication priority review requires impact score at or above "
                    f"{int(cfg.HIGH_DISRUPTION_UII_THRESHOLD)}."
                ),
            )

        facility_contribution = self._leading_facility_contribution(uii_result)
        if facility_contribution is None:
            return DecisionFlag(
                flag_type="PublicCommunicationPriorityFlag",
                triggered=False,
                explanation="No facility exposure contribution was identified for review.",
            )

        max_weighted_points = max(
            item.weighted_points for item in uii_result.weighted_contributions
        )
        triggered = (
            facility_contribution.weighted_points > 0
            and facility_contribution.weighted_points >= max_weighted_points
        )
        explanation = (
            f"This project has impact score {uii_result.final_score} and facility exposure "
            "is a leading contributor, supporting public communication priority review."
            if triggered
            else (
                "Facility exposure is not a leading contributor for public communication "
                "priority review."
            )
        )
        return DecisionFlag(
            flag_type="PublicCommunicationPriorityFlag",
            triggered=triggered,
            explanation=explanation,
            source_index="UII" if triggered else None,
            source_value=uii_score if triggered else None,
            threshold_used=float(cfg.HIGH_DISRUPTION_UII_THRESHOLD) if triggered else None,
            supporting_evidence={
                "facility_component": facility_contribution.component,
                "facility_weighted_points": facility_contribution.weighted_points,
            }
            if triggered
            else {},
        )

    def _build_coordination_review_flag(self, uoi_result: UOIPairResult) -> DecisionFlag:
        uoi_score = float(uoi_result.final_score)
        triggered = uoi_score >= cfg.STRONG_COORDINATION_UOI_THRESHOLD
        explanation = (
            f"Projects {uoi_result.project_id_a} and {uoi_result.project_id_b} show "
            f"coordination opportunity score {uoi_result.final_score}, meeting the "
            f"coordination review threshold {int(cfg.STRONG_COORDINATION_UOI_THRESHOLD)}."
            if triggered
            else (
                f"Coordination opportunity score {uoi_result.final_score} is below the "
                f"coordination review threshold {int(cfg.STRONG_COORDINATION_UOI_THRESHOLD)}."
            )
        )
        return DecisionFlag(
            flag_type="CoordinationReviewFlag",
            triggered=triggered,
            explanation=explanation,
            source_index="UOI" if triggered else None,
            source_value=uoi_score if triggered else None,
            threshold_used=float(cfg.STRONG_COORDINATION_UOI_THRESHOLD) if triggered else None,
        )

    def _build_monitoring_priority_flag(
        self,
        road_id: str,
        uri_result: URIResult,
        connected_project_count: int,
    ) -> DecisionFlag:
        uri_score = float(uri_result.final_score)
        triggered = (
            uri_score < cfg.FRAGILE_ROAD_URI_THRESHOLD and connected_project_count >= 1
        )
        explanation = (
            f"Road {road_id} has reliability score {uri_result.final_score} and connected "
            "project activity, supporting monitoring priority review."
            if triggered
            else (
                f"Road {road_id} does not meet monitoring priority review conditions."
            )
        )
        return DecisionFlag(
            flag_type="MonitoringPriorityFlag",
            triggered=triggered,
            explanation=explanation,
            source_index="URI" if triggered else None,
            source_value=uri_score if triggered else None,
            threshold_used=float(cfg.FRAGILE_ROAD_URI_THRESHOLD) if triggered else None,
            supporting_evidence={"connected_project_count": connected_project_count}
            if triggered
            else {},
        )

    def _build_normal_monitoring_flag(self, scope: str) -> DecisionFlag:
        scope_label = {
            "project": "project",
            "road": "road",
            "coordination": "coordination pair",
        }.get(scope, scope)
        return DecisionFlag(
            flag_type="NormalMonitoringFlag",
            triggered=True,
            explanation=(
                f"No elevated indicators were triggered for this {scope_label}; "
                "standard monitoring applies."
            ),
            source_index=None,
            source_value=None,
            threshold_used=None,
        )

    def _select_primary_flag(self, flags: list[DecisionFlag]) -> str:
        triggered_types = {flag.flag_type for flag in flags if flag.triggered}
        for flag_type in cfg.PRIMARY_FLAG_PRIORITY_ORDER:
            if flag_type in triggered_types:
                return flag_type
        return "NormalMonitoringFlag"

    def _build_project_explanation_notes(
        self,
        project_id: str,
        flags: list[DecisionFlag],
        primary_flag: str,
        uii_result: UIIResult,
    ) -> list[str]:
        notes = [
            (
                f"Project {project_id} decision-support insight uses existing UII score "
                f"{uii_result.final_score} ({uii_result.band})."
            ),
            f"Primary review flag: {primary_flag}.",
        ]
        for flag in flags:
            if flag.triggered and flag.flag_type != "NormalMonitoringFlag":
                notes.append(f"{flag.flag_type}: {flag.explanation}")
        notes.append("This insight supports municipal review and operational awareness.")
        return notes

    def _build_road_explanation_notes(
        self,
        road_id: str,
        flags: list[DecisionFlag],
        primary_flag: str,
        uri_result: URIResult,
        connected_project_count: int,
    ) -> list[str]:
        notes = [
            (
                f"Road {road_id} decision-support insight uses existing URI score "
                f"{uri_result.final_score} ({uri_result.band})."
            ),
            f"Connected project activity count: {connected_project_count}.",
            f"Primary review flag: {primary_flag}.",
        ]
        for flag in flags:
            if flag.triggered and flag.flag_type != "NormalMonitoringFlag":
                notes.append(f"{flag.flag_type}: {flag.explanation}")
        notes.append("This insight supports municipal review and operational awareness.")
        return notes

    def _build_coordination_explanation_notes(
        self,
        uoi_result: UOIPairResult,
        flags: list[DecisionFlag],
        primary_flag: str,
    ) -> list[str]:
        notes = [
            (
                f"Coordination insight for projects {uoi_result.project_id_a} and "
                f"{uoi_result.project_id_b} uses existing UOI score "
                f"{uoi_result.final_score} ({uoi_result.band})."
            ),
            f"Primary review flag: {primary_flag}.",
        ]
        for flag in flags:
            if flag.triggered and flag.flag_type != "NormalMonitoringFlag":
                notes.append(f"{flag.flag_type}: {flag.explanation}")
        notes.append("This insight supports municipal review and operational awareness.")
        return notes

    def _validate_generated_language(self, texts: list[str]) -> None:
        combined = " ".join(texts).lower()
        phrase_terms = [term for term in cfg.FORBIDDEN_DECISION_EXPLANATION_TERMS if " " in term]
        word_terms = [term for term in cfg.FORBIDDEN_DECISION_EXPLANATION_TERMS if " " not in term]
        for phrase in phrase_terms:
            if phrase in combined:
                raise ValueError(f"Forbidden decision explanation phrase detected: {phrase}")
        for word in word_terms:
            if re.search(rf"\b{re.escape(word)}\b", combined):
                raise ValueError(f"Forbidden decision explanation term detected: {word}")

    def _uri_scores_for_roads(
        self,
        road_ids: list[str],
        reference_date: date,
        graph_snapshot: nx.MultiDiGraph,
    ) -> dict[str, int]:
        scores: dict[str, int] = {}
        for road_id in road_ids:
            uri_result = self._uri_service.calculate_uri_for_road(
                road_id, reference_date=reference_date, graph_snapshot=graph_snapshot
            )
            scores[road_id] = uri_result.final_score
        return scores

    def _leading_facility_contribution(self, uii_result: UIIResult):
        for contribution in uii_result.weighted_contributions:
            if "facility" in contribution.component.lower():
                return contribution
        return None

    def _count_connected_projects(
        self, road_id: str, graph_snapshot: nx.MultiDiGraph
    ) -> int:
        edges = self._graph_query.get_edges_by_type(
            EDGE_LOCATED_ON, graph_snapshot=graph_snapshot
        )
        target = road_node_id(road_id)
        return sum(
            1
            for edge in edges
            if edge.target_node_id == target and edge.source_node_id.startswith("project:")
        )

    def _list_project_ids(self, graph_snapshot: nx.MultiDiGraph) -> list[str]:
        edges = self._graph_query.get_edges_by_type(
            EDGE_LOCATED_ON, graph_snapshot=graph_snapshot
        )
        project_ids = {
            edge.source_node_id.removeprefix("project:")
            for edge in edges
            if edge.source_node_id.startswith("project:")
        }
        return sorted(project_ids)

    def _list_road_ids(self, graph_snapshot: nx.MultiDiGraph) -> list[str]:
        edges = self._graph_query.get_edges_by_type(
            EDGE_LOCATED_ON, graph_snapshot=graph_snapshot
        )
        road_ids = {
            edge.target_node_id.removeprefix("road:")
            for edge in edges
            if edge.target_node_id.startswith("road:")
        }
        return sorted(road_ids)

    @staticmethod
    def _count_flags(
        project_insights: list[ProjectDecisionInsight],
        road_insights: list[RoadDecisionInsight],
        coordination_insights: list[CoordinationDecisionInsight],
    ) -> dict[str, int]:
        counts = {flag_type: 0 for flag_type in cfg.ALLOWED_FLAG_TYPES}
        for insight in (*project_insights, *road_insights, *coordination_insights):
            for flag in insight.flags:
                if flag.triggered:
                    counts[flag.flag_type] = counts.get(flag.flag_type, 0) + 1
        return counts
