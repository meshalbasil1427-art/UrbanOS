"""Read-only graph query operations."""

from __future__ import annotations

import networkx as nx

from app.graph.read_safety import read_only_graph
from app.graph.store import GraphStore
from app.schemas.graph import (
    GraphEdgeResponse,
    GraphNeighborResponse,
    GraphNodeResponse,
    GraphPathResponse,
    GraphStatsResponse,
    GraphSubgraphResponse,
)


class GraphQueryService:
    """Read-only query service over the active in-memory graph."""

    def __init__(self, graph_store: GraphStore) -> None:
        self._graph_store = graph_store

    def _resolve_graph(self, graph_snapshot: nx.MultiDiGraph | None) -> nx.MultiDiGraph:
        if graph_snapshot is not None:
            return graph_snapshot
        return self._graph_store.get_active_graph()

    def get_graph_stats(self, graph_snapshot: nx.MultiDiGraph | None = None) -> GraphStatsResponse:
        graph = self._resolve_graph(graph_snapshot)
        with read_only_graph(graph, "GraphQueryService.get_graph_stats"):
            node_types: dict[str, int] = {}
            for _node_id, attrs in graph.nodes(data=True):
                node_type = attrs.get("node_type", "unknown")
                node_types[node_type] = node_types.get(node_type, 0) + 1

            edge_types: dict[str, int] = {}
            for _source, _target, _key, data in graph.edges(keys=True, data=True):
                edge_type = data.get("edge_type", "unknown")
                edge_types[edge_type] = edge_types.get(edge_type, 0) + 1

            return GraphStatsResponse(
                node_count=graph.number_of_nodes(),
                edge_count=graph.number_of_edges(),
                node_types=node_types,
                edge_types=edge_types,
            )

    def get_neighbors(
        self,
        node_id: str,
        edge_type: str | None = None,
        graph_snapshot: nx.MultiDiGraph | None = None,
    ) -> GraphNeighborResponse:
        graph = self._resolve_graph(graph_snapshot)
        with read_only_graph(graph, "GraphQueryService.get_neighbors"):
            if node_id not in graph:
                return GraphNeighborResponse(node_id=node_id, neighbors=[], edges=[])

            neighbor_ids = self._undirected_neighbor_ids(graph, node_id)
            edges: list[GraphEdgeResponse] = []
            neighbors: list[GraphNodeResponse] = []

            for source, target, _key, data in graph.edges(keys=True, data=True):
                current_edge_type = data.get("edge_type")
                if edge_type and current_edge_type != edge_type:
                    continue
                if source == node_id and target in neighbor_ids:
                    edges.append(self._edge_to_dto(source, target, data))
                elif target == node_id and source in neighbor_ids:
                    edges.append(self._edge_to_dto(source, target, data))

            for neighbor_id in sorted(neighbor_ids):
                neighbors.append(self._node_to_dto(graph, neighbor_id))

            return GraphNeighborResponse(node_id=node_id, neighbors=neighbors, edges=edges)

    def get_subgraph(
        self,
        node_id: str,
        hops: int = 2,
        graph_snapshot: nx.MultiDiGraph | None = None,
    ) -> GraphSubgraphResponse:
        graph = self._resolve_graph(graph_snapshot)
        with read_only_graph(graph, "GraphQueryService.get_subgraph"):
            if node_id not in graph:
                return GraphSubgraphResponse(node_id=node_id, hops=hops, nodes=[], edges=[])

            visited = {node_id}
            frontier = {node_id}
            for _ in range(hops):
                next_frontier: set[str] = set()
                for current in frontier:
                    next_frontier.update(self._undirected_neighbor_ids(graph, current))
                next_frontier -= visited
                visited.update(next_frontier)
                frontier = next_frontier

            nodes = [self._node_to_dto(graph, current) for current in sorted(visited)]
            edges: list[GraphEdgeResponse] = []
            for source, target, _key, data in graph.edges(keys=True, data=True):
                if source in visited and target in visited:
                    edges.append(self._edge_to_dto(source, target, data))

            return GraphSubgraphResponse(node_id=node_id, hops=hops, nodes=nodes, edges=edges)

    def shortest_path(
        self,
        source_node_id: str,
        target_node_id: str,
        directed: bool = False,
        graph_snapshot: nx.MultiDiGraph | None = None,
    ) -> GraphPathResponse:
        graph = self._resolve_graph(graph_snapshot)
        with read_only_graph(graph, "GraphQueryService.shortest_path"):
            if source_node_id not in graph or target_node_id not in graph:
                return GraphPathResponse(
                    source_node_id=source_node_id,
                    target_node_id=target_node_id,
                    directed=directed,
                    path=[],
                    exists=False,
                )

            traversal_graph: nx.Graph | nx.MultiDiGraph = graph if directed else graph.to_undirected()
            try:
                path = nx.shortest_path(traversal_graph, source_node_id, target_node_id)
                return GraphPathResponse(
                    source_node_id=source_node_id,
                    target_node_id=target_node_id,
                    directed=directed,
                    path=list(path),
                    exists=True,
                )
            except nx.NetworkXNoPath:
                return GraphPathResponse(
                    source_node_id=source_node_id,
                    target_node_id=target_node_id,
                    directed=directed,
                    path=[],
                    exists=False,
                )

    def get_edges_by_type(
        self,
        edge_type: str,
        graph_snapshot: nx.MultiDiGraph | None = None,
    ) -> list[GraphEdgeResponse]:
        graph = self._resolve_graph(graph_snapshot)
        with read_only_graph(graph, "GraphQueryService.get_edges_by_type"):
            edges: list[GraphEdgeResponse] = []
            for source, target, _key, data in graph.edges(keys=True, data=True):
                if data.get("edge_type") == edge_type:
                    edges.append(self._edge_to_dto(source, target, data))
            return edges

    @staticmethod
    def _undirected_neighbor_ids(graph: nx.MultiDiGraph, node_id: str) -> set[str]:
        neighbors = set(graph.predecessors(node_id)) | set(graph.successors(node_id))
        neighbors.discard(node_id)
        return neighbors

    @staticmethod
    def _node_to_dto(graph: nx.MultiDiGraph, node_id: str) -> GraphNodeResponse:
        attrs = dict(graph.nodes[node_id])
        return GraphNodeResponse(node_id=node_id, attributes=attrs)

    @staticmethod
    def _edge_to_dto(source: str, target: str, data: dict) -> GraphEdgeResponse:
        attributes = {key: value for key, value in data.items() if key != "edge_type"}
        return GraphEdgeResponse(
            source_node_id=source,
            target_node_id=target,
            edge_type=data.get("edge_type", "unknown"),
            attributes=attributes,
        )
