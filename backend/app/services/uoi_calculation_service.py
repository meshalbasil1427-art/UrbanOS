"""Urban Coordination Opportunity Index calculation service."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime
from itertools import combinations
from threading import RLock
from typing import Any

import networkx as nx

from app.core import uoi_config as cfg
from app.core.config import resolve_reference_date
from app.graph.constants import (
    EDGE_ADJACENT_TO,
    EDGE_LOCATED_ON,
    EDGE_OVERLAPS_WITH,
    NODE_TYPE_FACILITY,
    NODE_TYPE_PROJECT,
    NODE_TYPE_ROAD,
)
from app.graph.exceptions import (
    UOIPairGatedOutError,
    UOIProjectNotFoundError,
    UOISelfPairError,
)
from app.graph.ids import project_node_id, road_node_id
from app.graph.read_safety import read_only_graph
from app.graph.store import GraphStore
from app.schemas.uoi import (
    UOIAllResponse,
    UOICandidatesResponse,
    UOIPairResult,
    UOISubScoreBreakdown,
    UOIWeightedContribution,
)
from app.services.graph_query import GraphQueryService
from app.services.uii_calculation_service import UIICalculationService
from app.services.uri_calculation_service import URICalculationService


@dataclass(frozen=True)
class _ProjectContext:
    project_id: str
    node_id: str
    attributes: dict[str, Any]
    affected_road_ids: list[str]
    districts: set[str]
    facility_ids: set[str]
    primary_road_id: str | None


class UOICalculationService:
    """Computes pairwise coordination opportunity scores between infrastructure projects."""

    def __init__(
        self,
        graph_query_service: GraphQueryService,
        uii_calculation_service: UIICalculationService,
        uri_calculation_service: URICalculationService,
        graph_store: GraphStore,
    ) -> None:
        self._graph_query = graph_query_service
        self._uii_service = uii_calculation_service
        self._uri_service = uri_calculation_service
        self._graph_store = graph_store
        self._cache_lock = RLock()
        self._all_response_cache: dict[tuple[int, date], UOIAllResponse] = {}

    def calculate_uoi_pair(
        self,
        project_id_a: str,
        project_id_b: str,
        reference_date: date | None = None,
        graph_snapshot: nx.MultiDiGraph | None = None,
    ) -> UOIPairResult:
        """Calculate UOI for one project pair."""
        self._ensure_distinct_projects(project_id_a, project_id_b)
        graph = graph_snapshot or self._graph_store.get_active_graph()
        with read_only_graph(graph, "UOICalculationService.calculate_uoi_pair"):
            project_a, project_b = self._canonical_pair(project_id_a, project_id_b)
            ref_date = resolve_reference_date(reference_date)
            context_a = self._build_project_context(project_a, graph)
            context_b = self._build_project_context(project_b, graph)
            if not self._passes_candidate_gate(context_a, context_b, graph):
                raise UOIPairGatedOutError(
                    f"Project pair '{project_a}' and '{project_b}' failed candidate gating."
                )
            return self._calculate_uoi_pair(context_a, context_b, ref_date, graph)

    def get_candidates_for_project(
        self,
        project_id: str,
        top_n: int = cfg.DEFAULT_TOP_N_CANDIDATES,
        reference_date: date | None = None,
    ) -> UOICandidatesResponse:
        """Return top-N pairwise coordination opportunities for one project."""
        graph_snapshot = self._graph_store.get_active_graph()
        with read_only_graph(graph_snapshot, "UOICalculationService.get_candidates_for_project"):
            ref_date = resolve_reference_date(reference_date)
            calculated_at = datetime.now()
            if self._get_project_attributes(project_node_id(project_id), graph_snapshot) is None:
                raise UOIProjectNotFoundError(
                    f"Project '{project_id}' was not found in the knowledge graph."
                )

            target_context = self._build_project_context(project_id, graph_snapshot)
            candidates: list[UOIPairResult] = []
            uii_score_cache: dict[str, float] = {}
            fragility_score_cache: dict[tuple[str | None, str], float] = {}
            for other_id in self._list_project_ids(graph_snapshot):
                if other_id == project_id:
                    continue
                other_context = self._build_project_context(other_id, graph_snapshot)
                if not self._passes_candidate_gate(target_context, other_context, graph_snapshot):
                    continue
                pair_result = self._calculate_uoi_pair(
                    target_context,
                    other_context,
                    ref_date,
                    graph_snapshot,
                    uii_score_cache,
                    fragility_score_cache,
                )
                candidates.append(pair_result)

            candidates.sort(key=lambda item: item.final_score, reverse=True)
            top_candidates = candidates[:top_n]
            return UOICandidatesResponse(
                project_id=project_id,
                candidates=top_candidates,
                count=len(top_candidates),
                calculated_at=calculated_at,
            )

    def calculate_uoi_all(
        self,
        reference_date: date | None = None,
        graph_snapshot: nx.MultiDiGraph | None = None,
    ) -> UOIAllResponse:
        """Calculate UOI for all gated-in project pairs."""
        graph_snapshot = graph_snapshot or self._graph_store.get_active_graph()
        with read_only_graph(graph_snapshot, "UOICalculationService.calculate_uoi_all"):
            ref_date = resolve_reference_date(reference_date)
            cache_key = (id(graph_snapshot), ref_date)
            with self._cache_lock:
                cached = self._all_response_cache.get(cache_key)
            if cached is not None:
                return cached

            calculated_at = datetime.now()
            project_ids = self._list_project_ids(graph_snapshot)
            contexts = {
                project_id: self._build_project_context(project_id, graph_snapshot)
                for project_id in project_ids
            }

            results: list[UOIPairResult] = []
            pairs_evaluated = 0
            pairs_gated_out = 0
            uii_score_cache: dict[str, float] = {}
            fragility_score_cache: dict[tuple[str | None, str], float] = {}

            for project_a, project_b in combinations(project_ids, 2):
                pairs_evaluated += 1
                context_a = contexts[project_a]
                context_b = contexts[project_b]
                if not self._passes_candidate_gate(context_a, context_b, graph_snapshot):
                    pairs_gated_out += 1
                    continue
                results.append(
                    self._calculate_uoi_pair(
                        context_a,
                        context_b,
                        ref_date,
                        graph_snapshot,
                        uii_score_cache,
                        fragility_score_cache,
                    )
                )

            response = UOIAllResponse(
                results=sorted(
                    results,
                    key=lambda item: (-item.final_score, item.project_id_a, item.project_id_b),
                ),
                pairs_evaluated=pairs_evaluated,
                pairs_gated_out=pairs_gated_out,
                calculated_at=calculated_at,
            )
            with self._cache_lock:
                # A graph swap changes object identity, so stale results are never reused.
                self._all_response_cache = {cache_key: response}
            return response

    def _calculate_uoi_pair(
        self,
        context_a: _ProjectContext,
        context_b: _ProjectContext,
        reference_date: date,
        graph_snapshot: nx.MultiDiGraph,
        uii_score_cache: dict[str, float] | None = None,
        fragility_score_cache: dict[tuple[str | None, str], float] | None = None,
    ) -> UOIPairResult:
        self._ensure_distinct_projects(context_a.project_id, context_b.project_id)
        project_a, project_b = self._canonical_pair(context_a.project_id, context_b.project_id)
        if context_a.project_id != project_a:
            context_a, context_b = context_b, context_a

        spatial = self._calculate_spatial_proximity_score(
            context_a.affected_road_ids, context_b.affected_road_ids, graph_snapshot
        )
        temporal = self._calculate_temporal_proximity_score(
            context_a.attributes, context_b.attributes
        )
        district = self._calculate_shared_district_score(context_a.districts, context_b.districts)
        disruption = self._calculate_combined_disruption_score(
            context_a.project_id,
            context_b.project_id,
            reference_date,
            graph_snapshot,
            uii_score_cache,
        )
        fragility = self._calculate_fragility_overlap_score(
            context_a,
            context_b,
            reference_date,
            graph_snapshot,
            fragility_score_cache,
        )
        facility = self._calculate_shared_facility_exposure_score(
            context_a.facility_ids, context_b.facility_ids
        )
        type_compat = self._calculate_project_type_compatibility_score(
            context_a.attributes, context_b.attributes
        )

        breakdown = UOISubScoreBreakdown(
            spatial_proximity_score=spatial,
            temporal_proximity_score=temporal,
            shared_district_score=district,
            combined_disruption_score=disruption,
            fragility_overlap_score=fragility,
            shared_facility_exposure_score=facility,
            project_type_compatibility_score=type_compat,
        )
        weighted_contributions = self._build_weighted_contributions(breakdown)
        weighted_sum = sum(item.weighted_points for item in weighted_contributions)
        final_score = self._finalize_uoi(weighted_sum)
        band = self._get_band(final_score)
        explanation_notes = self._build_explanation_notes(breakdown, context_a, context_b)

        return UOIPairResult(
            project_id_a=project_a,
            project_id_b=project_b,
            final_score=final_score,
            band=band,
            breakdown=breakdown,
            weighted_contributions=weighted_contributions,
            calculated_at=datetime.now(),
            explanation_notes=explanation_notes,
        )

    def _calculate_spatial_proximity_score(
        self,
        roads_a: list[str],
        roads_b: list[str],
        graph_snapshot: nx.MultiDiGraph,
    ) -> float:
        """SpatialProximityScore from shared or 1-hop adjacent roads."""
        set_a = set(roads_a)
        set_b = set(roads_b)
        if set_a.intersection(set_b):
            return float(cfg.SPATIAL_SAME_ROAD_SCORE)

        for road_a in roads_a:
            adjacent = self._one_hop_adjacent_roads(road_a, graph_snapshot)
            if set_b.intersection(adjacent):
                return float(cfg.SPATIAL_ADJACENT_ROAD_SCORE)

        return float(cfg.SPATIAL_NO_RELATION_SCORE)

    def _calculate_temporal_proximity_score(
        self,
        attrs_a: dict[str, Any],
        attrs_b: dict[str, Any],
    ) -> float:
        """TemporalProximityScore from planned date overlap or near-time gap."""
        start_a, end_a = self._planned_range(attrs_a)
        start_b, end_b = self._planned_range(attrs_b)
        if None in (start_a, end_a, start_b, end_b):
            return 0.0

        if self._ranges_overlap(start_a, end_a, start_b, end_b):
            return 100.0

        gap_days = self._temporal_gap_days(start_a, end_a, start_b, end_b)
        if gap_days >= cfg.TEMPORAL_NEAR_TIME_CAP_DAYS:
            return 0.0

        score = 100.0 * (1.0 - (gap_days / cfg.TEMPORAL_NEAR_TIME_CAP_DAYS))
        return self._clip(score)

    def _calculate_shared_district_score(
        self,
        districts_a: set[str],
        districts_b: set[str],
    ) -> float:
        """SharedDistrictScore when projects share a district."""
        if districts_a.intersection(districts_b):
            return 100.0
        return 0.0

    def _calculate_combined_disruption_score(
        self,
        project_id_a: str,
        project_id_b: str,
        reference_date: date,
        graph_snapshot: nx.MultiDiGraph,
        score_cache: dict[str, float] | None = None,
    ) -> float:
        """CombinedDisruptionScore as average of both UII final scores."""
        def score(project_id: str) -> float:
            if score_cache is not None and project_id in score_cache:
                return score_cache[project_id]
            result = self._uii_service.calculate_uii_for_project(
                project_id,
                reference_date=reference_date,
                graph_snapshot=graph_snapshot,
            )
            value = float(result.final_score)
            if score_cache is not None:
                score_cache[project_id] = value
            return value

        return (score(project_id_a) + score(project_id_b)) / 2.0

    def _calculate_fragility_overlap_score(
        self,
        context_a: _ProjectContext,
        context_b: _ProjectContext,
        reference_date: date,
        graph_snapshot: nx.MultiDiGraph,
        score_cache: dict[tuple[str | None, str], float] | None = None,
    ) -> float:
        """FragilityOverlapScore from average road fragility with URI exclusion."""
        def score(context: _ProjectContext) -> float:
            key = (context.primary_road_id, context.project_id)
            if score_cache is not None and key in score_cache:
                return score_cache[key]
            value = self._road_fragility(
                context.primary_road_id,
                context.project_id,
                reference_date,
                graph_snapshot,
            )
            if score_cache is not None:
                score_cache[key] = value
            return value

        fragility_a = score(context_a)
        fragility_b = score(context_b)
        return (fragility_a + fragility_b) / 2.0

    def _calculate_shared_facility_exposure_score(
        self,
        facilities_a: set[str],
        facilities_b: set[str],
    ) -> float:
        """SharedFacilityExposureScore from overlapping facility exposure."""
        shared_count = len(facilities_a.intersection(facilities_b))
        raw_points = shared_count * cfg.SHARED_FACILITY_POINTS_PER_MATCH
        return min(float(raw_points), float(cfg.SHARED_FACILITY_CAP))

    def _calculate_project_type_compatibility_score(
        self,
        attrs_a: dict[str, Any],
        attrs_b: dict[str, Any],
    ) -> float:
        """ProjectTypeCompatibilityScore from heuristic tier distance."""
        tier_a = self._project_type_tier(attrs_a.get("project_type", ""))
        tier_b = self._project_type_tier(attrs_b.get("project_type", ""))
        if tier_a is None or tier_b is None:
            return float(cfg.TYPE_COMPAT_UNKNOWN)

        distance = abs(tier_a - tier_b)
        if distance == 0:
            return float(cfg.TYPE_COMPAT_SAME_TIER)
        if distance == 1:
            return float(cfg.TYPE_COMPAT_ADJACENT_TIER)
        return float(cfg.TYPE_COMPAT_DISTANT_TIER)

    def _passes_candidate_gate(
        self,
        context_a: _ProjectContext,
        context_b: _ProjectContext,
        graph_snapshot: nx.MultiDiGraph,
    ) -> bool:
        """Cheap gate before expensive UII/URI scoring."""
        if self._calculate_spatial_proximity_score(
            context_a.affected_road_ids, context_b.affected_road_ids, graph_snapshot
        ) > cfg.SPATIAL_NO_RELATION_SCORE:
            return True

        if context_a.districts.intersection(context_b.districts):
            return True

        start_a, end_a = self._planned_range(context_a.attributes)
        start_b, end_b = self._planned_range(context_b.attributes)
        if None not in (start_a, end_a, start_b, end_b):
            if self._ranges_overlap(start_a, end_a, start_b, end_b):
                return True
            gap_days = self._temporal_gap_days(start_a, end_a, start_b, end_b)
            if gap_days < cfg.TEMPORAL_NEAR_TIME_CAP_DAYS:
                return True

        if self._has_overlaps_with_edge(context_a.node_id, context_b.node_id, graph_snapshot):
            return True

        return False

    def _build_explanation_notes(
        self,
        breakdown: UOISubScoreBreakdown,
        context_a: _ProjectContext,
        context_b: _ProjectContext,
    ) -> list[str]:
        """Build safe explanation notes without forbidden language."""
        notes = [
            (
                f"Pair {context_a.project_id} and {context_b.project_id} scored using "
                "seven heuristic coordination signals."
            ),
            f"Spatial proximity score: {breakdown.spatial_proximity_score:.1f}.",
            f"Temporal proximity score: {breakdown.temporal_proximity_score:.1f}.",
            f"Shared district score: {breakdown.shared_district_score:.1f}.",
            f"Combined disruption score: {breakdown.combined_disruption_score:.1f}.",
            f"Fragility overlap score: {breakdown.fragility_overlap_score:.1f}.",
            f"Shared facility exposure score: {breakdown.shared_facility_exposure_score:.1f}.",
            (
                "Project type compatibility score: "
                f"{breakdown.project_type_compatibility_score:.1f}."
            ),
        ]
        self._assert_notes_safe(notes)
        return notes

    def _build_weighted_contributions(
        self, breakdown: UOISubScoreBreakdown
    ) -> list[UOIWeightedContribution]:
        component_scores = {
            "spatial": breakdown.spatial_proximity_score,
            "temporal": breakdown.temporal_proximity_score,
            "district": breakdown.shared_district_score,
            "disruption": breakdown.combined_disruption_score,
            "fragility": breakdown.fragility_overlap_score,
            "facility": breakdown.shared_facility_exposure_score,
            "type_compat": breakdown.project_type_compatibility_score,
        }
        return [
            UOIWeightedContribution(
                component=component,
                weight=weight,
                sub_score=component_scores[component],
                weighted_points=weight * component_scores[component],
            )
            for component, weight in cfg.UOI_WEIGHTS.items()
        ]

    def _get_band(self, final_score: int) -> str:
        for band, (lower, upper) in cfg.UOI_BANDS.items():
            if lower <= final_score <= upper:
                return band
        return "Low"

    def _build_project_context(
        self,
        project_id: str,
        graph_snapshot: nx.MultiDiGraph,
    ) -> _ProjectContext:
        node_id = project_node_id(project_id)
        attrs = self._get_project_attributes(node_id, graph_snapshot)
        if attrs is None:
            raise UOIProjectNotFoundError(
                f"Project '{project_id}' was not found in the knowledge graph."
            )

        affected_roads = self._get_affected_road_ids(node_id, graph_snapshot)
        districts = self._districts_for_roads(affected_roads, graph_snapshot)
        facility_ids = self._facility_ids_for_roads(affected_roads, graph_snapshot)
        primary_road = affected_roads[0] if affected_roads else attrs.get("road_id")

        return _ProjectContext(
            project_id=project_id,
            node_id=node_id,
            attributes=attrs,
            affected_road_ids=affected_roads,
            districts=districts,
            facility_ids=facility_ids,
            primary_road_id=str(primary_road) if primary_road else None,
        )

    def _road_fragility(
        self,
        road_id: str | None,
        project_id: str,
        reference_date: date,
        graph_snapshot: nx.MultiDiGraph,
    ) -> float:
        if road_id is None:
            return 0.0
        uri_result = self._uri_service.calculate_uri_for_road(
            road_id,
            reference_date=reference_date,
            exclude_project_id=project_id,
            graph_snapshot=graph_snapshot,
        )
        return self._clip(100.0 - float(uri_result.final_score))

    def _facility_ids_for_roads(
        self,
        road_ids: list[str],
        graph_snapshot: nx.MultiDiGraph,
    ) -> set[str]:
        facility_ids: set[str] = set()
        for road_id in road_ids:
            neighbors = self._graph_query.get_neighbors(
                road_node_id(road_id), graph_snapshot=graph_snapshot
            )
            for neighbor in neighbors.neighbors:
                if neighbor.attributes.get("node_type") != NODE_TYPE_FACILITY:
                    continue
                facility_id = neighbor.attributes.get("facility_id")
                if facility_id:
                    facility_ids.add(str(facility_id))
        return facility_ids

    def _districts_for_roads(
        self,
        road_ids: list[str],
        graph_snapshot: nx.MultiDiGraph,
    ) -> set[str]:
        districts: set[str] = set()
        for road_id in road_ids:
            subgraph = self._graph_query.get_subgraph(
                road_node_id(road_id), hops=0, graph_snapshot=graph_snapshot
            )
            if not subgraph.nodes:
                continue
            district = subgraph.nodes[0].attributes.get("district")
            if district:
                districts.add(str(district))
        return districts

    def _one_hop_adjacent_roads(
        self,
        road_id: str,
        graph_snapshot: nx.MultiDiGraph,
    ) -> set[str]:
        neighbors = self._graph_query.get_neighbors(
            road_node_id(road_id), edge_type=EDGE_ADJACENT_TO, graph_snapshot=graph_snapshot
        )
        adjacent: set[str] = set()
        for neighbor in neighbors.neighbors:
            if neighbor.attributes.get("node_type") != NODE_TYPE_ROAD:
                continue
            neighbor_road_id = neighbor.attributes.get("road_id")
            if neighbor_road_id:
                adjacent.add(str(neighbor_road_id))
        return adjacent

    def _has_overlaps_with_edge(
        self,
        node_id_a: str,
        node_id_b: str,
        graph_snapshot: nx.MultiDiGraph,
    ) -> bool:
        neighbors = self._graph_query.get_neighbors(
            node_id_a, edge_type=EDGE_OVERLAPS_WITH, graph_snapshot=graph_snapshot
        )
        neighbor_ids = {neighbor.node_id for neighbor in neighbors.neighbors}
        return node_id_b in neighbor_ids

    def _get_affected_road_ids(
        self,
        project_node_id_value: str,
        graph_snapshot: nx.MultiDiGraph,
    ) -> list[str]:
        neighbors = self._graph_query.get_neighbors(
            project_node_id_value, edge_type=EDGE_LOCATED_ON, graph_snapshot=graph_snapshot
        )
        road_ids: list[str] = []
        for neighbor in neighbors.neighbors:
            if neighbor.attributes.get("node_type") != NODE_TYPE_ROAD:
                continue
            road_id = neighbor.attributes.get("road_id")
            if road_id:
                road_ids.append(str(road_id))
        return sorted(set(road_ids))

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

    def _get_project_attributes(
        self,
        node_id: str,
        graph_snapshot: nx.MultiDiGraph,
    ) -> dict[str, Any] | None:
        subgraph = self._graph_query.get_subgraph(node_id, hops=0, graph_snapshot=graph_snapshot)
        if not subgraph.nodes:
            return None
        node = subgraph.nodes[0]
        if node.attributes.get("node_type") != NODE_TYPE_PROJECT:
            return None
        return node.attributes

    @staticmethod
    def _ensure_distinct_projects(project_id_a: str, project_id_b: str) -> None:
        if project_id_a == project_id_b:
            raise UOISelfPairError(
                f"Project '{project_id_a}' cannot be evaluated for coordination with itself."
            )

    @staticmethod
    def _canonical_pair(project_id_a: str, project_id_b: str) -> tuple[str, str]:
        if project_id_a <= project_id_b:
            return project_id_a, project_id_b
        return project_id_b, project_id_a

    @staticmethod
    def _finalize_uoi(weighted_sum: float) -> int:
        score = round(weighted_sum / 100.0)
        return int(max(0, min(100, score)))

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

    def _planned_range(self, attrs: dict[str, Any]) -> tuple[date | None, date | None]:
        return (
            self._parse_date(attrs.get("planned_start")),
            self._parse_date(attrs.get("planned_end")),
        )

    @staticmethod
    def _ranges_overlap(start_a: date, end_a: date, start_b: date, end_b: date) -> bool:
        return start_a <= end_b and start_b <= end_a

    @staticmethod
    def _temporal_gap_days(start_a: date, end_a: date, start_b: date, end_b: date) -> int:
        if end_a < start_b:
            return max(0, (start_b - end_a).days)
        if end_b < start_a:
            return max(0, (start_a - end_b).days)
        return 0

    def _project_type_tier(self, project_type: Any) -> int | None:
        normalized = self._normalize(project_type)
        if not normalized:
            return None
        if normalized not in cfg.PROJECT_TYPE_TIERS:
            return None
        return cfg.PROJECT_TYPE_TIERS[normalized]

    @staticmethod
    def _assert_notes_safe(notes: list[str]) -> None:
        combined = " ".join(notes).lower()
        for term in cfg.FORBIDDEN_EXPLANATION_TERMS:
            if term in combined:
                raise ValueError(f"Forbidden explanation term detected: {term}")
