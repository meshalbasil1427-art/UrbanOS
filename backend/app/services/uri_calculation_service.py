"""Urban Reliability Index calculation service."""

from __future__ import annotations

from datetime import date, datetime
from typing import Any

import networkx as nx

from app.core import uri_config as cfg
from app.core.config import resolve_reference_date
from app.graph.constants import (
    EDGE_WITHIN_DISTRICT,
    NODE_TYPE_COMPLAINT,
    NODE_TYPE_FACILITY,
    NODE_TYPE_PROJECT,
    NODE_TYPE_ROAD,
    NODE_TYPE_TRAFFIC,
)
from app.graph.exceptions import URIRoadNotFoundError
from app.graph.ids import road_node_id
from app.graph.read_safety import read_only_graph
from app.graph.store import GraphStore
from app.schemas.uri import (
    URIAllResponse,
    URIResult,
    URISubScoreBreakdown,
    URIWeightedContribution,
)
from app.services.graph_query import GraphQueryService


class URICalculationService:
    """Computes deterministic Urban Reliability Index scores from the knowledge graph."""

    def __init__(self, graph_query_service: GraphQueryService, graph_store: GraphStore) -> None:
        self._graph_query = graph_query_service
        self._graph_store = graph_store

    def calculate_uri_for_road(
        self,
        road_id: str,
        reference_date: date | None = None,
        exclude_project_id: str | None = None,
        graph_snapshot: nx.MultiDiGraph | None = None,
    ) -> URIResult:
        """Calculate URI for a single road."""
        graph = graph_snapshot or self._graph_store.get_active_graph()
        with read_only_graph(graph, "URICalculationService.calculate_uri_for_road"):
            ref_date = resolve_reference_date(reference_date)
            node_id = road_node_id(road_id)
            road_attrs = self._get_road_attributes(node_id, graph_snapshot=graph)
            if road_attrs is None:
                raise URIRoadNotFoundError(f"Road '{road_id}' was not found in the knowledge graph.")
            return self._calculate_uri(
                node_id,
                road_id,
                road_attrs,
                ref_date,
                exclude_project_id=exclude_project_id,
                graph_snapshot=graph,
            )

    def calculate_uri_all(
        self,
        reference_date: date | None = None,
        graph_snapshot: nx.MultiDiGraph | None = None,
    ) -> URIAllResponse:
        """Calculate URI for every road in the knowledge graph."""
        graph = graph_snapshot or self._graph_store.get_active_graph()
        with read_only_graph(graph, "URICalculationService.calculate_uri_all"):
            ref_date = resolve_reference_date(reference_date)
            calculated_at = datetime.now()
            results: list[URIResult] = []
            for road_id in self._list_road_ids(graph_snapshot=graph):
                node_id = road_node_id(road_id)
                road_attrs = self._get_road_attributes(node_id, graph_snapshot=graph)
                if road_attrs is None:
                    continue
                results.append(
                    self._calculate_uri(
                        node_id,
                        road_id,
                        road_attrs,
                        ref_date,
                        graph_snapshot=graph,
                    )
                )
            return URIAllResponse(
                results=sorted(results, key=lambda item: item.road_id),
                count=len(results),
                calculated_at=calculated_at,
            )

    def _calculate_uri(
        self,
        node_id: str,
        road_id: str,
        road_attrs: dict[str, Any],
        reference_date: date,
        exclude_project_id: str | None = None,
        graph_snapshot: nx.MultiDiGraph | None = None,
    ) -> URIResult:
        notes: list[str] = []
        neighbors = self._graph_query.get_neighbors(node_id, graph_snapshot=graph_snapshot)

        age_score, age_notes = self.calculate_age_score(road_attrs)
        notes.extend(age_notes)

        maintenance_score, maintenance_notes = self.calculate_maintenance_score(
            road_attrs, reference_date
        )
        notes.extend(maintenance_notes)

        complaint_score, complaint_notes = self.calculate_complaint_score(
            neighbors, reference_date
        )
        notes.extend(complaint_notes)

        traffic_score, traffic_notes = self.calculate_traffic_stress_score(neighbors)
        notes.extend(traffic_notes)

        project_score = self.calculate_project_activity_score(
            neighbors, reference_date, exclude_project_id=exclude_project_id
        )
        facility_score = self.calculate_facility_criticality_score(neighbors)
        road_importance_score = self.calculate_road_importance_score(road_attrs)

        breakdown = URISubScoreBreakdown(
            age_score=age_score,
            maintenance_score=maintenance_score,
            complaint_score=complaint_score,
            traffic_stress_score=traffic_score,
            project_activity_score=project_score,
            facility_criticality_score=facility_score,
            road_importance_score=road_importance_score,
        )

        weighted_contributions = self._build_weighted_contributions(breakdown)
        weighted_sum = sum(item.weighted_points for item in weighted_contributions)
        final_score = self._finalize_uri(weighted_sum)
        band = self._classify_band(final_score)

        return URIResult(
            road_id=road_id,
            road_node_id=node_id,
            final_score=final_score,
            band=band,
            breakdown=breakdown,
            weighted_contributions=weighted_contributions,
            calculated_at=datetime.now(),
            explanation_notes=notes,
        )

    def calculate_age_score(self, road_attrs: dict[str, Any]) -> tuple[float, list[str]]:
        """Calculate AgeScore from road surface age."""
        notes: list[str] = []
        surface_age = road_attrs.get("surface_age_years")
        if surface_age is None:
            notes.append(
                f"Missing surface_age_years; using neutral score {cfg.NEUTRAL_SCORE_MISSING_AGE}."
            )
            return float(cfg.NEUTRAL_SCORE_MISSING_AGE), notes

        score = 100.0 - ((float(surface_age) / cfg.AGE_CAP_YEARS) * 100.0)
        return self._clip(score), notes

    def calculate_maintenance_score(
        self,
        road_attrs: dict[str, Any],
        reference_date: date,
    ) -> tuple[float, list[str]]:
        """Calculate MaintenanceScore from last maintenance date."""
        notes: list[str] = []
        last_maintenance = road_attrs.get("last_maintenance")
        if not last_maintenance:
            notes.append(
                "Missing last_maintenance; "
                f"using neutral score {cfg.NEUTRAL_SCORE_MISSING_MAINTENANCE}."
            )
            return float(cfg.NEUTRAL_SCORE_MISSING_MAINTENANCE), notes

        maintenance_date = self._parse_date(last_maintenance)
        if maintenance_date is None:
            notes.append(
                "Invalid last_maintenance date; "
                f"using neutral score {cfg.NEUTRAL_SCORE_MISSING_MAINTENANCE}."
            )
            return float(cfg.NEUTRAL_SCORE_MISSING_MAINTENANCE), notes

        months_since = self._months_between(maintenance_date, reference_date)
        score = 100.0 - ((months_since / cfg.MAINTENANCE_CAP_MONTHS) * 100.0)
        return self._clip(score), notes

    def calculate_complaint_score(
        self,
        neighbors: Any,
        reference_date: date,
    ) -> tuple[float, list[str]]:
        """Calculate ComplaintScore from complaint neighbors."""
        notes: list[str] = []
        complaints = [
            neighbor
            for neighbor in neighbors.neighbors
            if neighbor.attributes.get("node_type") == NODE_TYPE_COMPLAINT
        ]

        if not complaints:
            return 100.0, notes

        invalid_date_count = 0
        weighted_points = 0.0

        for complaint in complaints:
            attrs = complaint.attributes
            complaint_date = self._parse_date(attrs.get("date"))
            if complaint_date is None:
                invalid_date_count += 1
            elif not self._within_lookback_months(complaint_date, reference_date):
                continue

            severity = self._normalize(attrs.get("severity", ""))
            weighted_points += float(
                cfg.COMPLAINT_SEVERITY_WEIGHTS.get(
                    severity, cfg.COMPLAINT_SEVERITY_UNKNOWN_WEIGHT
                )
            )

        if invalid_date_count:
            notes.append(
                f"{invalid_date_count} complaints on this road had unparseable dates "
                "and were included without lookback filtering."
            )

        score = 100.0 - ((weighted_points / cfg.COMPLAINT_POINTS_CAP) * 100.0)
        return self._clip(score), notes

    def calculate_traffic_stress_score(self, neighbors: Any) -> tuple[float, list[str]]:
        """Calculate TrafficStressScore from traffic record neighbors."""
        notes: list[str] = []
        traffic_records = [
            neighbor
            for neighbor in neighbors.neighbors
            if neighbor.attributes.get("node_type") == NODE_TYPE_TRAFFIC
        ]

        if not traffic_records:
            notes.append(
                f"No traffic data available; using neutral score {cfg.NEUTRAL_SCORE_MISSING_TRAFFIC}."
            )
            return float(cfg.NEUTRAL_SCORE_MISSING_TRAFFIC), notes

        volumes: list[float] = []
        speeds: list[float] = []
        congestion_weights: list[float] = []

        for record in traffic_records:
            attrs = record.attributes
            volumes.append(float(attrs.get("traffic_volume", 0)))
            speeds.append(float(attrs.get("average_speed", 0)))
            congestion_weights.append(
                cfg.congestion_level_weight(attrs.get("congestion_level", ""))
            )

        avg_volume = sum(volumes) / len(volumes)
        avg_speed = sum(speeds) / len(speeds)
        avg_congestion = sum(congestion_weights) / len(congestion_weights)

        volume_ratio = avg_volume / cfg.TRAFFIC_VOLUME_CAP
        congestion_ratio = avg_congestion
        speed_ratio = max(0.0, (cfg.FREE_FLOW_SPEED_KMH - avg_speed) / cfg.FREE_FLOW_SPEED_KMH)

        stress = (
            cfg.TRAFFIC_STRESS_VOLUME_WEIGHT * volume_ratio
            + cfg.TRAFFIC_STRESS_CONGESTION_WEIGHT * congestion_ratio
            + cfg.TRAFFIC_STRESS_SPEED_WEIGHT * speed_ratio
        )
        score = 100.0 - (stress * 100.0)
        return self._clip(score), notes

    def calculate_project_activity_score(
        self,
        neighbors: Any,
        reference_date: date,
        exclude_project_id: str | None = None,
    ) -> float:
        """Calculate ProjectActivityScore from project neighbors."""
        projects = [
            neighbor
            for neighbor in neighbors.neighbors
            if neighbor.attributes.get("node_type") == NODE_TYPE_PROJECT
        ]

        if not projects:
            return 100.0

        total_penalty = 0.0
        for project in projects:
            if exclude_project_id and project.attributes.get("project_id") == exclude_project_id:
                continue
            total_penalty += self._project_penalty(project.attributes, reference_date)

        total_penalty = min(total_penalty, float(cfg.PROJECT_ACTIVITY_PENALTY_CAP))
        return self._clip(100.0 - total_penalty)

    def calculate_facility_criticality_score(self, neighbors: Any) -> float:
        """Calculate FacilityCriticalityScore from facility neighbors."""
        facilities = [
            neighbor
            for neighbor in neighbors.neighbors
            if neighbor.attributes.get("node_type") == NODE_TYPE_FACILITY
        ]

        if not facilities:
            return 100.0

        total_penalty = 0.0
        for facility in facilities:
            attrs = facility.attributes
            distance_m = float(attrs.get("distance_m", 0))
            if distance_m > cfg.FACILITY_PROXIMITY_THRESHOLD_M:
                continue

            facility_type = self._normalize(attrs.get("facility_type", ""))
            base_penalty = cfg.FACILITY_TYPE_PENALTIES.get(
                facility_type, cfg.FACILITY_UNKNOWN_TYPE_PENALTY
            )
            distance_factor = 1.0 - (distance_m / cfg.FACILITY_PROXIMITY_THRESHOLD_M)
            total_penalty += base_penalty * distance_factor

        total_penalty = min(total_penalty, float(cfg.FACILITY_PENALTY_CAP))
        return self._clip(100.0 - total_penalty)

    def calculate_road_importance_score(self, road_attrs: dict[str, Any]) -> float:
        """Calculate RoadImportanceScore from road type."""
        road_type = self._normalize(road_attrs.get("road_type", ""))
        return float(cfg.ROAD_TYPE_SCORES.get(road_type, cfg.ROAD_TYPE_SCORES["unknown"]))

    def _project_penalty(self, attrs: dict[str, Any], reference_date: date) -> float:
        status = self._normalize(attrs.get("status", ""))
        if status in cfg.PROJECT_COMPLETED_STATUSES or status in cfg.PROJECT_CANCELLED_STATUSES:
            return 0.0

        planned_start = self._parse_date(attrs.get("planned_start"))
        planned_end = self._parse_date(attrs.get("planned_end"))

        if status in cfg.PROJECT_ACTIVE_STATUSES:
            return float(cfg.PROJECT_ACTIVE_PENALTY)

        if (
            planned_start is not None
            and planned_end is not None
            and planned_start <= reference_date <= planned_end
        ):
            return float(cfg.PROJECT_ACTIVE_PENALTY)

        if planned_start is None:
            return 0.0

        if planned_start <= reference_date:
            return 0.0

        days_until_start = (planned_start - reference_date).days
        if 0 <= days_until_start <= 30:
            return float(cfg.PROJECT_PLANNED_30_DAYS_PENALTY)
        if 31 <= days_until_start <= 60:
            return float(cfg.PROJECT_PLANNED_60_DAYS_PENALTY)
        return 0.0

    def _build_weighted_contributions(
        self, breakdown: URISubScoreBreakdown
    ) -> list[URIWeightedContribution]:
        component_scores = {
            "age": breakdown.age_score,
            "maintenance": breakdown.maintenance_score,
            "complaints": breakdown.complaint_score,
            "traffic": breakdown.traffic_stress_score,
            "project_activity": breakdown.project_activity_score,
            "facility": breakdown.facility_criticality_score,
            "road_type": breakdown.road_importance_score,
        }
        return [
            URIWeightedContribution(
                component=component,
                weight=weight,
                sub_score=component_scores[component],
                weighted_points=weight * component_scores[component],
            )
            for component, weight in cfg.URI_WEIGHTS.items()
        ]

    def _finalize_uri(self, weighted_sum: float) -> int:
        score = round(weighted_sum / 100.0)
        return int(max(0, min(100, score)))

    def _classify_band(self, final_score: int) -> str:
        for band, (lower, upper) in cfg.URI_BANDS.items():
            if lower <= final_score <= upper:
                return band
        return "Critical"

    def _list_road_ids(self, graph_snapshot: nx.MultiDiGraph | None = None) -> list[str]:
        edges = self._graph_query.get_edges_by_type(
            EDGE_WITHIN_DISTRICT, graph_snapshot=graph_snapshot
        )
        road_ids = {
            edge.source_node_id.removeprefix("road:")
            for edge in edges
            if edge.source_node_id.startswith("road:")
        }
        return sorted(road_ids)

    def _get_road_attributes(
        self,
        node_id: str,
        graph_snapshot: nx.MultiDiGraph | None = None,
    ) -> dict[str, Any] | None:
        subgraph = self._graph_query.get_subgraph(node_id, hops=0, graph_snapshot=graph_snapshot)
        if not subgraph.nodes:
            return None
        node = subgraph.nodes[0]
        if node.attributes.get("node_type") != NODE_TYPE_ROAD:
            return None
        return node.attributes

    @staticmethod
    def _clip(score: float) -> float:
        return max(0.0, min(100.0, score))

    @staticmethod
    def _normalize(value: Any) -> str:
        return str(value).strip().lower()

    @staticmethod
    def _parse_date(value: Any) -> date | None:
        if not value:
            return None
        try:
            return date.fromisoformat(str(value))
        except ValueError:
            return None

    @staticmethod
    def _months_between(start: date, end: date) -> float:
        months = (end.year - start.year) * 12 + (end.month - start.month)
        if end.day < start.day:
            months -= 1
        return max(0.0, float(months))

    @staticmethod
    def _within_lookback_months(complaint_date: date, reference_date: date) -> bool:
        year = reference_date.year
        month = reference_date.month - cfg.COMPLAINT_LOOKBACK_MONTHS
        while month <= 0:
            month += 12
            year -= 1
        earliest = date(year, month, min(reference_date.day, 28))
        return earliest <= complaint_date <= reference_date
