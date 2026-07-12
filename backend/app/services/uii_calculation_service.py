"""Urban Impact Index calculation service."""

from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any

import networkx as nx

from app.core import uii_config as cfg
from app.core.config import resolve_reference_date
from app.graph.constants import (
    EDGE_ADJACENT_TO,
    EDGE_LOCATED_ON,
    EDGE_NEAR_FACILITY,
    EDGE_REPORTED_ON,
    EDGE_TRAFFIC_OBSERVED_ON,
    EDGE_WITHIN_DISTRICT,
    NODE_TYPE_COMPLAINT,
    NODE_TYPE_FACILITY,
    NODE_TYPE_PROJECT,
    NODE_TYPE_ROAD,
    NODE_TYPE_TRAFFIC,
)
from app.graph.exceptions import UIIProjectNoAffectedRoadsError, UIIProjectNotFoundError
from app.graph.ids import project_node_id, road_node_id
from app.graph.read_safety import read_only_graph
from app.graph.store import GraphStore
from app.schemas.uii import (
    UIIAllResponse,
    UIIResult,
    UIISubScoreBreakdown,
    UIIWeightedContribution,
)
from app.services.graph_query import GraphQueryService
from app.services.uri_calculation_service import URICalculationService


class UIICalculationService:
    """Computes deterministic Urban Impact Index scores for infrastructure projects."""

    def __init__(
        self,
        graph_query_service: GraphQueryService,
        uri_calculation_service: URICalculationService,
        graph_store: GraphStore,
    ) -> None:
        self._graph_query = graph_query_service
        self._uri_service = uri_calculation_service
        self._graph_store = graph_store

    def calculate_uii_for_project(
        self,
        project_id: str,
        reference_date: date | None = None,
        graph_snapshot: nx.MultiDiGraph | None = None,
    ) -> UIIResult:
        """Calculate UII for a single infrastructure project."""
        graph = graph_snapshot or self._graph_store.get_active_graph()
        with read_only_graph(graph, "UIICalculationService.calculate_uii_for_project"):
            return self._calculate_uii_for_project(
                project_id,
                resolve_reference_date(reference_date),
                graph,
            )

    def calculate_uii_all(self, reference_date: date | None = None) -> UIIAllResponse:
        """Calculate UII for every project in the knowledge graph."""
        graph_snapshot = self._graph_store.get_active_graph()
        with read_only_graph(graph_snapshot, "UIICalculationService.calculate_uii_all"):
            ref_date = resolve_reference_date(reference_date)
            calculated_at = datetime.now()
            results: list[UIIResult] = []
            for project_id in self._list_project_ids(graph_snapshot):
                try:
                    results.append(
                        self._calculate_uii_for_project(project_id, ref_date, graph_snapshot)
                    )
                except UIIProjectNoAffectedRoadsError:
                    continue
            return UIIAllResponse(
                results=sorted(results, key=lambda item: item.project_id),
                count=len(results),
                calculated_at=calculated_at,
            )

    def _calculate_uii_for_project(
        self,
        project_id: str,
        reference_date: date,
        graph_snapshot: nx.MultiDiGraph,
    ) -> UIIResult:
        """Calculate UII using a fixed graph snapshot."""
        node_id = project_node_id(project_id)
        project_attrs = self._get_project_attributes(node_id, graph_snapshot)
        if project_attrs is None:
            raise UIIProjectNotFoundError(
                f"Project '{project_id}' was not found in the knowledge graph."
            )

        affected_road_ids = self._get_affected_road_ids(node_id, graph_snapshot)
        if not affected_road_ids:
            raise UIIProjectNoAffectedRoadsError(
                f"Project '{project_id}' has no affected roads via LOCATED_ON edges."
            )

        notes: list[str] = []

        road_crit_score = self._calculate_road_criticality_score(
            affected_road_ids, project_id, reference_date, graph_snapshot
        )

        direct_traffic_score, direct_notes = self._calculate_direct_traffic_pressure_score(
            affected_road_ids, graph_snapshot
        )
        notes.extend(direct_notes)

        adjacent_traffic_score, adjacent_notes = self._calculate_adjacent_traffic_pressure_score(
            affected_road_ids, graph_snapshot
        )
        notes.extend(adjacent_notes)

        facility_score, facility_notes = self._calculate_facility_exposure_score(
            affected_road_ids, graph_snapshot
        )
        notes.extend(facility_notes)

        duration_score, duration_notes = self._calculate_duration_severity_score(project_attrs)
        notes.extend(duration_notes)

        project_type_score, type_notes = self._calculate_project_type_severity_score(
            project_attrs
        )
        notes.extend(type_notes)

        complaint_score, complaint_notes = self._calculate_complaint_sensitivity_score(
            affected_road_ids, reference_date, graph_snapshot
        )
        notes.extend(complaint_notes)

        district_score, district_notes = self._calculate_district_concentration_score(
            affected_road_ids, project_id, reference_date, graph_snapshot
        )
        notes.extend(district_notes)

        breakdown = UIISubScoreBreakdown(
            road_criticality_score=road_crit_score,
            direct_traffic_pressure_score=direct_traffic_score,
            adjacent_traffic_pressure_score=adjacent_traffic_score,
            facility_exposure_score=facility_score,
            duration_severity_score=duration_score,
            project_type_severity_score=project_type_score,
            complaint_sensitivity_score=complaint_score,
            district_concentration_score=district_score,
        )

        weighted_contributions = self._build_weighted_contributions(breakdown)
        weighted_sum = sum(item.weighted_points for item in weighted_contributions)
        final_score = self._finalize_uii(weighted_sum)
        band = self._classify_band(final_score)

        return UIIResult(
            project_id=project_id,
            project_node_id=node_id,
            affected_road_ids=affected_road_ids,
            final_score=final_score,
            band=band,
            breakdown=breakdown,
            weighted_contributions=weighted_contributions,
            calculated_at=datetime.now(),
            explanation_notes=notes,
        )

    def _calculate_road_criticality_score(
        self,
        affected_road_ids: list[str],
        project_id: str,
        reference_date: date,
        graph_snapshot: nx.MultiDiGraph,
    ) -> float:
        """RoadCriticalityScore = MAX(100 - URI) across affected roads."""
        scores: list[float] = []
        for road_id in affected_road_ids:
            uri_result = self._uri_service.calculate_uri_for_road(
                road_id,
                reference_date=reference_date,
                exclude_project_id=project_id,
                graph_snapshot=graph_snapshot,
            )
            scores.append(100.0 - float(uri_result.final_score))
        return self._clip(max(scores))

    def _calculate_direct_traffic_pressure_score(
        self,
        affected_road_ids: list[str],
        graph_snapshot: nx.MultiDiGraph,
    ) -> tuple[float, list[str]]:
        """DirectTrafficPressureScore = MAX traffic pressure across affected roads."""
        notes: list[str] = []
        scores: list[float] = []
        for road_id in affected_road_ids:
            pressure, road_notes = self._traffic_pressure_for_road(road_id, graph_snapshot)
            scores.append(pressure)
            notes.extend(road_notes)
        if not scores:
            return float(cfg.NEUTRAL_SCORE_MISSING_TRAFFIC), notes
        return self._clip(max(scores)), notes

    def _calculate_adjacent_traffic_pressure_score(
        self,
        affected_road_ids: list[str],
        graph_snapshot: nx.MultiDiGraph,
    ) -> tuple[float, list[str]]:
        """AdjacentTrafficPressureScore with 1-hop decay."""
        notes: list[str] = []
        adjacent_road_ids = self._get_adjacent_road_ids(affected_road_ids, graph_snapshot)

        if not adjacent_road_ids:
            notes.append("No adjacent roads found; adjacent traffic pressure score is 0.")
            return 0.0, notes

        pressure_scores: list[float] = []
        for road_id in adjacent_road_ids:
            pressure, road_notes = self._traffic_pressure_for_road(road_id, graph_snapshot)
            pressure_scores.append(pressure)
            notes.extend(road_notes)

        if not pressure_scores:
            return 0.0, notes

        average_pressure = sum(pressure_scores) / len(pressure_scores)
        score = average_pressure * cfg.ADJACENT_ROAD_DECAY_FACTOR
        return self._clip(score), notes

    def _calculate_facility_exposure_score(
        self,
        affected_road_ids: list[str],
        graph_snapshot: nx.MultiDiGraph,
    ) -> tuple[float, list[str]]:
        """FacilityExposureScore = SUM facility exposure across affected roads, capped."""
        notes: list[str] = []
        total_raw_points = 0.0
        has_facility_data = False

        for road_id in affected_road_ids:
            road_points, road_has_data, road_notes = self._facility_raw_points_for_road(
                road_id, graph_snapshot
            )
            total_raw_points += road_points
            if road_has_data:
                has_facility_data = True
            notes.extend(road_notes)

        if not has_facility_data:
            return float(cfg.NEUTRAL_SCORE_MISSING_FACILITY_DATA), notes

        capped_points = min(total_raw_points, float(cfg.FACILITY_EXPOSURE_CAP))
        score = (capped_points / cfg.FACILITY_EXPOSURE_CAP) * 100.0
        return self._clip(score), notes

    def _calculate_duration_severity_score(
        self, project_attrs: dict[str, Any]
    ) -> tuple[float, list[str]]:
        """DurationSeverityScore from planned duration."""
        notes: list[str] = []
        duration_days = project_attrs.get("duration_days")

        if duration_days is None:
            planned_start = self._parse_date(project_attrs.get("planned_start"))
            planned_end = self._parse_date(project_attrs.get("planned_end"))
            if planned_start is None or planned_end is None:
                notes.append(
                    "Missing or invalid project duration; "
                    f"using neutral score {cfg.NEUTRAL_SCORE_MISSING_DURATION}."
                )
                return float(cfg.NEUTRAL_SCORE_MISSING_DURATION), notes
            duration_days = (planned_end - planned_start).days + 1

        score = (float(duration_days) / cfg.DURATION_SEVERITY_CAP_DAYS) * 100.0
        return self._clip(score), notes

    def _calculate_project_type_severity_score(
        self, project_attrs: dict[str, Any]
    ) -> tuple[float, list[str]]:
        """ProjectTypeSeverityScore from project type mapping."""
        notes: list[str] = []
        project_type = self._normalize(project_attrs.get("project_type", ""))

        if not project_type or project_type not in cfg.PROJECT_TYPE_SEVERITY:
            notes.append(
                "Missing or unknown project_type; "
                f"using severity score {cfg.PROJECT_TYPE_UNKNOWN_SEVERITY}."
            )
            return float(cfg.PROJECT_TYPE_UNKNOWN_SEVERITY), notes

        return float(cfg.PROJECT_TYPE_SEVERITY[project_type]), notes

    def _calculate_complaint_sensitivity_score(
        self,
        affected_road_ids: list[str],
        reference_date: date,
        graph_snapshot: nx.MultiDiGraph,
    ) -> tuple[float, list[str]]:
        """ComplaintSensitivityScore = SUM complaint weights across affected roads, capped."""
        notes: list[str] = []
        total_raw_points = 0.0

        for road_id in affected_road_ids:
            road_points, road_notes = self._complaint_raw_points_for_road(
                road_id, reference_date, graph_snapshot
            )
            total_raw_points += road_points
            notes.extend(road_notes)

        capped_points = min(total_raw_points, float(cfg.COMPLAINT_SENSITIVITY_CAP))
        score = (capped_points / cfg.COMPLAINT_SENSITIVITY_CAP) * 100.0
        return self._clip(score), notes

    def _calculate_district_concentration_score(
        self,
        affected_road_ids: list[str],
        project_id: str,
        reference_date: date,
        graph_snapshot: nx.MultiDiGraph,
    ) -> tuple[float, list[str]]:
        """DistrictConcentrationScore from co-located project density."""
        notes: list[str] = []
        districts = self._get_districts_for_roads(affected_road_ids, graph_snapshot)

        if not districts:
            notes.append("District could not be determined; district concentration score is 0.")
            return 0.0, notes

        window_start = reference_date - timedelta(days=cfg.DISTRICT_CONCENTRATION_LOOKBACK_DAYS)
        window_end = reference_date + timedelta(days=cfg.DISTRICT_CONCENTRATION_LOOKBACK_DAYS)

        count_other = 0
        for other_project_id in self._list_project_ids(graph_snapshot):
            if other_project_id == project_id:
                continue
            other_attrs = self._get_project_attributes(
                project_node_id(other_project_id), graph_snapshot
            )
            if other_attrs is None:
                continue
            other_roads = self._get_affected_road_ids(
                project_node_id(other_project_id), graph_snapshot
            )
            other_districts = self._get_districts_for_roads(other_roads, graph_snapshot)
            if not districts.intersection(other_districts):
                continue
            if self._project_relevant_for_concentration(other_attrs, window_start, window_end):
                count_other += 1

        raw_points = count_other * cfg.DISTRICT_CONCENTRATION_PER_PROJECT_POINTS
        capped_points = min(float(raw_points), float(cfg.DISTRICT_CONCENTRATION_CAP))
        score = (capped_points / cfg.DISTRICT_CONCENTRATION_CAP) * 100.0
        return self._clip(score), notes

    def _traffic_pressure_for_road(
        self,
        road_id: str,
        graph_snapshot: nx.MultiDiGraph,
    ) -> tuple[float, list[str]]:
        """Compute traffic pressure score (0-100) for a single road."""
        notes: list[str] = []
        neighbors = self._graph_query.get_neighbors(
            road_node_id(road_id), graph_snapshot=graph_snapshot
        )
        traffic_records = [
            neighbor
            for neighbor in neighbors.neighbors
            if neighbor.attributes.get("node_type") == NODE_TYPE_TRAFFIC
        ]

        if not traffic_records:
            notes.append(
                f"No traffic data for road '{road_id}'; "
                f"using neutral score {cfg.NEUTRAL_SCORE_MISSING_TRAFFIC}."
            )
            return float(cfg.NEUTRAL_SCORE_MISSING_TRAFFIC), notes

        volumes: list[float] = []
        speeds: list[float] = []
        congestion_weights: list[float] = []

        for record in traffic_records:
            attrs = record.attributes
            volumes.append(float(attrs.get("traffic_volume", 0)))
            speeds.append(float(attrs.get("average_speed", 0)))
            congestion = self._normalize(attrs.get("congestion_level", ""))
            congestion_weights.append(
                cfg.CONGESTION_LEVEL_IMPACT_WEIGHTS.get(
                    congestion, cfg.CONGESTION_LEVEL_IMPACT_WEIGHTS["unknown"]
                )
            )

        avg_volume = sum(volumes) / len(volumes)
        avg_speed = sum(speeds) / len(speeds)
        avg_congestion = sum(congestion_weights) / len(congestion_weights)

        volume_ratio = avg_volume / cfg.TRAFFIC_VOLUME_CAP
        speed_ratio = max(0.0, (cfg.FREE_FLOW_SPEED_KMH - avg_speed) / cfg.FREE_FLOW_SPEED_KMH)

        traffic_pressure = (
            cfg.TRAFFIC_PRESSURE_COMPONENT_WEIGHTS["volume"] * volume_ratio
            + cfg.TRAFFIC_PRESSURE_COMPONENT_WEIGHTS["congestion"] * avg_congestion
            + cfg.TRAFFIC_PRESSURE_COMPONENT_WEIGHTS["speed"] * speed_ratio
        )
        return self._clip(traffic_pressure * 100.0), notes

    def _facility_raw_points_for_road(
        self,
        road_id: str,
        graph_snapshot: nx.MultiDiGraph,
    ) -> tuple[float, bool, list[str]]:
        """Return raw facility exposure points for a road."""
        notes: list[str] = []
        neighbors = self._graph_query.get_neighbors(
            road_node_id(road_id), graph_snapshot=graph_snapshot
        )
        facilities = [
            neighbor
            for neighbor in neighbors.neighbors
            if neighbor.attributes.get("node_type") == NODE_TYPE_FACILITY
        ]

        if not facilities:
            return 0.0, False, notes

        raw_points = 0.0
        for facility in facilities:
            attrs = facility.attributes
            distance_m = float(attrs.get("distance_m", 0))
            if distance_m > cfg.FACILITY_PROXIMITY_THRESHOLD_M:
                continue

            facility_type = self._normalize(attrs.get("facility_type", ""))
            base_weight = cfg.FACILITY_TYPE_IMPACT_WEIGHTS.get(
                facility_type, cfg.FACILITY_UNKNOWN_TYPE_IMPACT_WEIGHT
            )
            distance_factor = 1.0 - (distance_m / cfg.FACILITY_PROXIMITY_THRESHOLD_M)
            raw_points += base_weight * distance_factor

        return raw_points, True, notes

    def _complaint_raw_points_for_road(
        self,
        road_id: str,
        reference_date: date,
        graph_snapshot: nx.MultiDiGraph,
    ) -> tuple[float, list[str]]:
        """Return raw complaint sensitivity points for a road."""
        notes: list[str] = []
        neighbors = self._graph_query.get_neighbors(
            road_node_id(road_id), graph_snapshot=graph_snapshot
        )
        complaints = [
            neighbor
            for neighbor in neighbors.neighbors
            if neighbor.attributes.get("node_type") == NODE_TYPE_COMPLAINT
        ]

        if not complaints:
            return 0.0, notes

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
                cfg.COMPLAINT_SEVERITY_WEIGHTS.get(severity, cfg.COMPLAINT_SEVERITY_UNKNOWN_WEIGHT)
            )

        if invalid_date_count:
            notes.append(
                f"{invalid_date_count} complaints on road '{road_id}' had unparseable dates "
                "and were included without lookback filtering."
            )

        return weighted_points, notes

    def _get_affected_road_ids(
        self,
        project_node_id: str,
        graph_snapshot: nx.MultiDiGraph,
    ) -> list[str]:
        """Return road IDs connected to a project via LOCATED_ON edges."""
        neighbors = self._graph_query.get_neighbors(
            project_node_id, edge_type=EDGE_LOCATED_ON, graph_snapshot=graph_snapshot
        )
        road_ids: list[str] = []
        for neighbor in neighbors.neighbors:
            if neighbor.attributes.get("node_type") != NODE_TYPE_ROAD:
                continue
            road_id = neighbor.attributes.get("road_id")
            if road_id:
                road_ids.append(str(road_id))
        return sorted(set(road_ids))

    def _get_adjacent_road_ids(
        self,
        affected_road_ids: list[str],
        graph_snapshot: nx.MultiDiGraph,
    ) -> list[str]:
        """Return 1-hop adjacent road IDs, excluding affected roads, capped deterministically."""
        affected_set = set(affected_road_ids)
        adjacent: set[str] = set()

        for road_id in sorted(affected_road_ids):
            neighbors = self._graph_query.get_neighbors(
                road_node_id(road_id),
                edge_type=EDGE_ADJACENT_TO,
                graph_snapshot=graph_snapshot,
            )
            for neighbor in neighbors.neighbors:
                if neighbor.attributes.get("node_type") != NODE_TYPE_ROAD:
                    continue
                neighbor_road_id = neighbor.attributes.get("road_id")
                if neighbor_road_id and neighbor_road_id not in affected_set:
                    adjacent.add(str(neighbor_road_id))

        return sorted(adjacent)[: cfg.MAX_ADJACENT_ROADS_CONSIDERED]

    def _get_districts_for_roads(
        self,
        road_ids: list[str],
        graph_snapshot: nx.MultiDiGraph,
    ) -> set[str]:
        """Return district names for the given roads."""
        districts: set[str] = set()
        for road_id in road_ids:
            attrs = self._get_road_attributes(road_node_id(road_id), graph_snapshot)
            if attrs and attrs.get("district"):
                districts.add(str(attrs["district"]))
        return districts

    def _project_relevant_for_concentration(
        self,
        project_attrs: dict[str, Any],
        window_start: date,
        window_end: date,
    ) -> bool:
        status = self._normalize(project_attrs.get("status", ""))
        if status in cfg.DISTRICT_CONCENTRATION_ACTIVE_STATUSES:
            return True

        planned_start = self._parse_date(project_attrs.get("planned_start"))
        planned_end = self._parse_date(project_attrs.get("planned_end"))
        if planned_start is not None and planned_end is not None:
            return planned_start <= window_end and planned_end >= window_start
        return False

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

    def _get_road_attributes(
        self,
        node_id: str,
        graph_snapshot: nx.MultiDiGraph,
    ) -> dict[str, Any] | None:
        subgraph = self._graph_query.get_subgraph(node_id, hops=0, graph_snapshot=graph_snapshot)
        if not subgraph.nodes:
            return None
        node = subgraph.nodes[0]
        if node.attributes.get("node_type") != NODE_TYPE_ROAD:
            return None
        return node.attributes

    def _build_weighted_contributions(
        self, breakdown: UIISubScoreBreakdown
    ) -> list[UIIWeightedContribution]:
        component_scores = {
            "road_criticality": breakdown.road_criticality_score,
            "direct_traffic": breakdown.direct_traffic_pressure_score,
            "adjacent_traffic": breakdown.adjacent_traffic_pressure_score,
            "facility_exposure": breakdown.facility_exposure_score,
            "duration": breakdown.duration_severity_score,
            "project_type": breakdown.project_type_severity_score,
            "complaint_sensitivity": breakdown.complaint_sensitivity_score,
            "district_concentration": breakdown.district_concentration_score,
        }
        return [
            UIIWeightedContribution(
                component=component,
                weight=weight,
                sub_score=component_scores[component],
                weighted_points=weight * component_scores[component],
            )
            for component, weight in cfg.UII_WEIGHTS.items()
        ]

    def _finalize_uii(self, weighted_sum: float) -> int:
        score = round(weighted_sum / 100.0)
        return int(max(0, min(100, score)))

    def _classify_band(self, final_score: int) -> str:
        for band, (lower, upper) in cfg.UII_BANDS.items():
            if lower <= final_score <= upper:
                return band
        return "Low"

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
    def _within_lookback_months(complaint_date: date, reference_date: date) -> bool:
        year = reference_date.year
        month = reference_date.month - cfg.COMPLAINT_SENSITIVITY_LOOKBACK_MONTHS
        while month <= 0:
            month += 12
            year -= 1
        earliest = date(year, month, min(reference_date.day, 28))
        return earliest <= complaint_date <= reference_date
