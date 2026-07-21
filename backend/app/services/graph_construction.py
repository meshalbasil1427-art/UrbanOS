"""Graph construction from existing data services."""

from __future__ import annotations

from datetime import date

import networkx as nx

from app.graph.constants import (
    EDGE_ADJACENT_TO,
    EDGE_LOCATED_ON,
    EDGE_NEAR_FACILITY,
    EDGE_OVERLAPS_WITH,
    EDGE_REPORTED_ON,
    EDGE_TRAFFIC_OBSERVED_ON,
    EDGE_WITHIN_DISTRICT,
)
from app.graph.exceptions import GraphConstructionError
from app.graph.ids import (
    complaint_node_id,
    district_node_id,
    facility_node_id,
    project_node_id,
    road_node_id,
    traffic_node_id,
)
from app.graph.nodes import (
    ComplaintNode,
    DistrictNode,
    FacilityNode,
    ProjectNode,
    RoadNode,
    TrafficRecordNode,
)
from app.models.complaint import Complaint
from app.models.facility import Facility
from app.models.project import Project
from app.models.road_adjacency import RoadAdjacency
from app.models.traffic import TrafficRecord
from app.services.complaint_service import ComplaintService
from app.services.facility_service import FacilityService
from app.services.project_service import ProjectService
from app.services.road_adjacency_service import RoadAdjacencyService
from app.services.road_service import RoadService
from app.services.traffic_service import TrafficService


class GraphConstructionService:
    """Builds a NetworkX MultiDiGraph from existing application services."""

    def __init__(
        self,
        road_service: RoadService,
        project_service: ProjectService,
        complaint_service: ComplaintService,
        facility_service: FacilityService,
        traffic_service: TrafficService,
        road_adjacency_service: RoadAdjacencyService,
    ) -> None:
        self._road_service = road_service
        self._project_service = project_service
        self._complaint_service = complaint_service
        self._facility_service = facility_service
        self._traffic_service = traffic_service
        self._road_adjacency_service = road_adjacency_service

    async def build_graph(self) -> nx.MultiDiGraph:
        """Build a complete graph in a local variable without mutating the active graph."""
        roads = await self._road_service.list_all()
        projects = await self._project_service.list_all()
        complaints = await self._complaint_service.list_all()
        facilities = await self._facility_service.list_all()
        traffic_records = await self._traffic_service.list_all()
        adjacency_records = await self._road_adjacency_service.list_all()

        graph = nx.MultiDiGraph()
        node_ids: set[str] = set()
        road_ids = {road.road_id for road in roads}

        districts = {road.district for road in roads if road.district}
        for district_name in sorted(districts):
            district = DistrictNode(
                node_id=district_node_id(district_name),
                district_name=district_name,
            )
            self._add_node(graph, node_ids, district)

        for road in roads:
            if not road.district:
                raise GraphConstructionError(f"Road '{road.road_id}' is missing a district.")

            road_node = RoadNode(
                node_id=road_node_id(road.road_id),
                road_id=road.road_id,
                road_name=road.road_name,
                district=road.district,
                road_type=road.road_type,
                length_km=road.length_km,
                lanes=road.lanes,
                surface_age_years=road.surface_age_years,
                last_maintenance=road.last_maintenance,
            )
            self._add_node(graph, node_ids, road_node)
            self._add_edge(
                graph,
                road_node.node_id,
                district_node_id(road.district),
                EDGE_WITHIN_DISTRICT,
            )

        for project in projects:
            self._add_project_node(graph, node_ids, road_ids, project)

        for complaint in complaints:
            self._add_complaint_node(graph, node_ids, road_ids, complaint)

        for facility in facilities:
            self._add_facility_node(graph, node_ids, road_ids, facility)

        for record in traffic_records:
            self._add_traffic_node(graph, node_ids, road_ids, record)

        for adjacency in self._normalize_adjacency_records(adjacency_records):
            self._add_adjacency_edges(graph, road_ids, adjacency)

        self._add_project_overlap_edges(graph, projects)

        return graph

    @staticmethod
    def _normalize_adjacency_records(
        adjacency_records: list[RoadAdjacency],
    ) -> list[RoadAdjacency]:
        """Collapse duplicate/reverse rows into one canonical undirected road pair.

        The raw CSV and its API remain unchanged. For graph attributes, the shortest
        record wins; equal-distance records use the lexical connection type so the
        result does not depend on source-row order.
        """
        by_pair: dict[tuple[str, str], RoadAdjacency] = {}
        for record in adjacency_records:
            source_road_id, target_road_id = sorted(
                (record.source_road_id, record.target_road_id)
            )
            candidate = record.model_copy(
                update={
                    "source_road_id": source_road_id,
                    "target_road_id": target_road_id,
                }
            )
            pair = (source_road_id, target_road_id)
            current = by_pair.get(pair)
            if current is None or (
                candidate.distance_m,
                candidate.connection_type,
            ) < (
                current.distance_m,
                current.connection_type,
            ):
                by_pair[pair] = candidate

        return [by_pair[pair] for pair in sorted(by_pair)]

    def _add_node(self, graph: nx.MultiDiGraph, node_ids: set[str], node) -> None:
        if node.node_id in node_ids:
            raise GraphConstructionError(f"Duplicate node_id collision: {node.node_id}")
        node_ids.add(node.node_id)
        graph.add_node(node.node_id, **node.model_dump())

    def _add_edge(
        self,
        graph: nx.MultiDiGraph,
        source: str,
        target: str,
        edge_type: str,
        **attributes,
    ) -> None:
        if source == target:
            raise GraphConstructionError(
                f"Self-loop is not allowed for edge type '{edge_type}' on node '{source}'."
            )
        graph.add_edge(source, target, edge_type=edge_type, **attributes)

    def _add_project_node(
        self,
        graph: nx.MultiDiGraph,
        node_ids: set[str],
        road_ids: set[str],
        project: Project,
    ) -> None:
        if project.road_id not in road_ids:
            raise GraphConstructionError(
                f"Project '{project.project_id}' references unknown road '{project.road_id}'."
            )

        target_road_node = road_node_id(project.road_id)
        if target_road_node not in node_ids:
            raise GraphConstructionError(
                f"Project '{project.project_id}' cannot connect to missing road node '{target_road_node}'."
            )

        node = ProjectNode(
            node_id=project_node_id(project.project_id),
            project_id=project.project_id,
            road_id=project.road_id,
            agency=project.agency,
            project_type=project.project_type,
            planned_start=project.planned_start,
            planned_end=project.planned_end,
            priority=project.priority,
            status=project.status,
        )
        self._add_node(graph, node_ids, node)
        self._add_edge(graph, node.node_id, target_road_node, EDGE_LOCATED_ON)

    def _add_complaint_node(
        self,
        graph: nx.MultiDiGraph,
        node_ids: set[str],
        road_ids: set[str],
        complaint: Complaint,
    ) -> None:
        if complaint.road_id not in road_ids:
            raise GraphConstructionError(
                f"Complaint '{complaint.complaint_id}' references unknown road '{complaint.road_id}'."
            )

        target_road_node = road_node_id(complaint.road_id)
        node = ComplaintNode(
            node_id=complaint_node_id(complaint.complaint_id),
            complaint_id=complaint.complaint_id,
            road_id=complaint.road_id,
            category=complaint.category,
            severity=complaint.severity,
            status=complaint.status,
            date=complaint.date,
        )
        self._add_node(graph, node_ids, node)
        self._add_edge(graph, node.node_id, target_road_node, EDGE_REPORTED_ON)

    def _add_facility_node(
        self,
        graph: nx.MultiDiGraph,
        node_ids: set[str],
        road_ids: set[str],
        facility: Facility,
    ) -> None:
        if facility.road_id not in road_ids:
            raise GraphConstructionError(
                f"Facility '{facility.facility_id}' references unknown road '{facility.road_id}'."
            )

        source_road_node = road_node_id(facility.road_id)
        node = FacilityNode(
            node_id=facility_node_id(facility.facility_id),
            facility_id=facility.facility_id,
            road_id=facility.road_id,
            facility_name=facility.facility_name,
            facility_type=facility.facility_type,
            distance_m=facility.distance_m,
        )
        self._add_node(graph, node_ids, node)
        self._add_edge(
            graph,
            source_road_node,
            node.node_id,
            EDGE_NEAR_FACILITY,
            distance_m=facility.distance_m,
        )

    def _add_traffic_node(
        self,
        graph: nx.MultiDiGraph,
        node_ids: set[str],
        road_ids: set[str],
        record: TrafficRecord,
    ) -> None:
        if record.road_id not in road_ids:
            raise GraphConstructionError(
                f"Traffic record for road '{record.road_id}' at hour {record.hour} is invalid."
            )

        node = TrafficRecordNode(
            node_id=traffic_node_id(record.road_id, record.hour),
            road_id=record.road_id,
            hour=record.hour,
            traffic_volume=record.traffic_volume,
            average_speed=record.average_speed,
            congestion_level=record.congestion_level,
        )
        self._add_node(graph, node_ids, node)
        self._add_edge(
            graph,
            node.node_id,
            road_node_id(record.road_id),
            EDGE_TRAFFIC_OBSERVED_ON,
            hour=record.hour,
        )

    def _add_adjacency_edges(
        self,
        graph: nx.MultiDiGraph,
        road_ids: set[str],
        adjacency: RoadAdjacency,
    ) -> None:
        if adjacency.source_road_id not in road_ids:
            raise GraphConstructionError(
                f"Adjacency source road '{adjacency.source_road_id}' does not exist."
            )
        if adjacency.target_road_id not in road_ids:
            raise GraphConstructionError(
                f"Adjacency target road '{adjacency.target_road_id}' does not exist."
            )
        if adjacency.source_road_id == adjacency.target_road_id:
            raise GraphConstructionError(
                f"Adjacency self-loop is not allowed for road '{adjacency.source_road_id}'."
            )

        source = road_node_id(adjacency.source_road_id)
        target = road_node_id(adjacency.target_road_id)
        edge_attrs = {
            "connection_type": adjacency.connection_type,
            "distance_m": adjacency.distance_m,
        }
        self._add_edge(graph, source, target, EDGE_ADJACENT_TO, **edge_attrs)
        self._add_edge(graph, target, source, EDGE_ADJACENT_TO, **edge_attrs)

    def _add_project_overlap_edges(self, graph: nx.MultiDiGraph, projects: list[Project]) -> None:
        for left_index, left_project in enumerate(projects):
            for right_project in projects[left_index + 1 :]:
                if not self._projects_overlap(left_project, right_project):
                    continue

                left_node = project_node_id(left_project.project_id)
                right_node = project_node_id(right_project.project_id)
                overlap_attrs = {"shared_road_id": left_project.road_id}
                self._add_edge(
                    graph,
                    left_node,
                    right_node,
                    EDGE_OVERLAPS_WITH,
                    **overlap_attrs,
                )
                self._add_edge(
                    graph,
                    right_node,
                    left_node,
                    EDGE_OVERLAPS_WITH,
                    **overlap_attrs,
                )

    @staticmethod
    def _projects_overlap(left: Project, right: Project) -> bool:
        if left.road_id != right.road_id:
            return False
        left_start = date.fromisoformat(left.planned_start)
        left_end = date.fromisoformat(left.planned_end)
        right_start = date.fromisoformat(right.planned_start)
        right_end = date.fromisoformat(right.planned_end)
        return left_start <= right_end and right_start <= left_end
