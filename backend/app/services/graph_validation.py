"""Graph validation reporting."""

from __future__ import annotations

import networkx as nx

from app.graph.constants import (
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
    SEVERITY_CRITICAL,
    SEVERITY_INFO,
    SEVERITY_WARNING,
)
from app.graph.ids import road_node_id
from app.graph.read_safety import read_only_graph
from app.schemas.graph import GraphValidationIssue, GraphValidationReport


class GraphValidationService:
    """Validates structural properties of an in-memory graph."""

    def validate(self, graph: nx.MultiDiGraph) -> GraphValidationReport:
        with read_only_graph(graph, "GraphValidationService.validate"):
            issues: list[GraphValidationIssue] = []

            issues.extend(self._detect_self_loops(graph))
            issues.extend(self._detect_orphan_nodes(graph))
            issues.extend(self._detect_missing_required_edges(graph))
            issues.extend(self._detect_road_id_mismatches(graph))
            issues.extend(self._detect_disconnected_components(graph))

            has_critical = any(issue.severity == SEVERITY_CRITICAL for issue in issues)
            return GraphValidationReport(
                is_valid=not has_critical,
                issue_count=len(issues),
                issues=issues,
            )

    def _detect_self_loops(self, graph: nx.MultiDiGraph) -> list[GraphValidationIssue]:
        issues: list[GraphValidationIssue] = []
        for source, target, _key, data in graph.edges(keys=True, data=True):
            if source == target:
                issues.append(
                    GraphValidationIssue(
                        severity=SEVERITY_CRITICAL,
                        code="SELF_LOOP",
                        message=f"Self-loop detected on node '{source}'.",
                        node_id=source,
                        edge_id=f"{source}->{target}:{data.get('edge_type', 'unknown')}",
                    )
                )
        return issues

    def _detect_orphan_nodes(self, graph: nx.MultiDiGraph) -> list[GraphValidationIssue]:
        issues: list[GraphValidationIssue] = []
        undirected = graph.to_undirected()
        for node_id, attrs in graph.nodes(data=True):
            if undirected.degree(node_id) == 0:
                issues.append(
                    GraphValidationIssue(
                        severity=SEVERITY_CRITICAL,
                        code="ORPHAN_NODE",
                        message=f"Node '{node_id}' has no graph relationships.",
                        node_id=node_id,
                    )
                )
        return issues

    def _detect_missing_required_edges(self, graph: nx.MultiDiGraph) -> list[GraphValidationIssue]:
        issues: list[GraphValidationIssue] = []

        for node_id, attrs in graph.nodes(data=True):
            node_type = attrs.get("node_type")

            if node_type == NODE_TYPE_ROAD:
                if not any(
                    data.get("edge_type") == EDGE_WITHIN_DISTRICT
                    for _source, _target, _key, data in graph.out_edges(node_id, keys=True, data=True)
                ):
                    issues.append(
                        GraphValidationIssue(
                            severity=SEVERITY_CRITICAL,
                            code="MISSING_REQUIRED_EDGE",
                            message=f"Road node '{node_id}' is missing WITHIN_DISTRICT edge.",
                            node_id=node_id,
                        )
                    )

            elif node_type == NODE_TYPE_PROJECT:
                if not any(
                    data.get("edge_type") == EDGE_LOCATED_ON
                    for _source, _target, _key, data in graph.out_edges(node_id, keys=True, data=True)
                ):
                    issues.append(
                        GraphValidationIssue(
                            severity=SEVERITY_CRITICAL,
                            code="MISSING_REQUIRED_EDGE",
                            message=f"Project node '{node_id}' is missing LOCATED_ON edge.",
                            node_id=node_id,
                        )
                    )

            elif node_type == NODE_TYPE_COMPLAINT:
                if not any(
                    data.get("edge_type") == EDGE_REPORTED_ON
                    for _source, _target, _key, data in graph.out_edges(node_id, keys=True, data=True)
                ):
                    issues.append(
                        GraphValidationIssue(
                            severity=SEVERITY_CRITICAL,
                            code="MISSING_REQUIRED_EDGE",
                            message=f"Complaint node '{node_id}' is missing REPORTED_ON edge.",
                            node_id=node_id,
                        )
                    )

            elif node_type == NODE_TYPE_FACILITY:
                if not any(
                    data.get("edge_type") == EDGE_NEAR_FACILITY
                    for _source, _target, _key, data in graph.in_edges(node_id, keys=True, data=True)
                ):
                    issues.append(
                        GraphValidationIssue(
                            severity=SEVERITY_CRITICAL,
                            code="MISSING_REQUIRED_EDGE",
                            message=f"Facility node '{node_id}' is missing incoming NEAR_FACILITY edge.",
                            node_id=node_id,
                        )
                    )

            elif node_type == NODE_TYPE_TRAFFIC:
                if not any(
                    data.get("edge_type") == EDGE_TRAFFIC_OBSERVED_ON
                    for _source, _target, _key, data in graph.out_edges(node_id, keys=True, data=True)
                ):
                    issues.append(
                        GraphValidationIssue(
                            severity=SEVERITY_CRITICAL,
                            code="MISSING_REQUIRED_EDGE",
                            message=(
                                f"Traffic node '{node_id}' is missing TRAFFIC_OBSERVED_ON edge."
                            ),
                            node_id=node_id,
                        )
                    )

        return issues

    def _detect_road_id_mismatches(self, graph: nx.MultiDiGraph) -> list[GraphValidationIssue]:
        issues: list[GraphValidationIssue] = []

        for node_id, attrs in graph.nodes(data=True):
            node_type = attrs.get("node_type")
            road_id = attrs.get("road_id")
            if not road_id:
                continue

            expected_target = road_node_id(road_id)

            if node_type == NODE_TYPE_PROJECT:
                if not self._has_edge_to(graph, node_id, expected_target, EDGE_LOCATED_ON):
                    issues.append(self._mismatch_issue(node_id, road_id, EDGE_LOCATED_ON))

            elif node_type == NODE_TYPE_COMPLAINT:
                if not self._has_edge_to(graph, node_id, expected_target, EDGE_REPORTED_ON):
                    issues.append(self._mismatch_issue(node_id, road_id, EDGE_REPORTED_ON))

            elif node_type == NODE_TYPE_FACILITY:
                if not self._has_edge_from(graph, expected_target, node_id, EDGE_NEAR_FACILITY):
                    issues.append(self._mismatch_issue(node_id, road_id, EDGE_NEAR_FACILITY))

            elif node_type == NODE_TYPE_TRAFFIC:
                if not self._has_edge_to(graph, node_id, expected_target, EDGE_TRAFFIC_OBSERVED_ON):
                    issues.append(self._mismatch_issue(node_id, road_id, EDGE_TRAFFIC_OBSERVED_ON))

        return issues

    def _detect_disconnected_components(self, graph: nx.MultiDiGraph) -> list[GraphValidationIssue]:
        if graph.number_of_nodes() == 0:
            return []

        undirected = graph.to_undirected()
        components = list(nx.connected_components(undirected))
        if len(components) <= 1:
            return []

        sizes = sorted((len(component) for component in components), reverse=True)
        return [
            GraphValidationIssue(
                severity=SEVERITY_INFO,
                code="DISCONNECTED_COMPONENTS",
                message=(
                    f"Graph contains {len(components)} disconnected components "
                    f"with sizes {sizes}."
                ),
            )
        ]

    @staticmethod
    def _has_edge_to(
        graph: nx.MultiDiGraph,
        source: str,
        target: str,
        edge_type: str,
    ) -> bool:
        for _source, _target, _key, data in graph.out_edges(source, keys=True, data=True):
            if _target == target and data.get("edge_type") == edge_type:
                return True
        return False

    @staticmethod
    def _has_edge_from(
        graph: nx.MultiDiGraph,
        source: str,
        target: str,
        edge_type: str,
    ) -> bool:
        for _source, _target, _key, data in graph.in_edges(target, keys=True, data=True):
            if _source == source and data.get("edge_type") == edge_type:
                return True
        return False

    @staticmethod
    def _mismatch_issue(node_id: str, road_id: str, edge_type: str) -> GraphValidationIssue:
        return GraphValidationIssue(
            severity=SEVERITY_WARNING,
            code="ROAD_ID_EDGE_MISMATCH",
            message=(
                f"Node '{node_id}' road_id '{road_id}' does not match authoritative "
                f"'{edge_type}' edge target."
            ),
            node_id=node_id,
        )
