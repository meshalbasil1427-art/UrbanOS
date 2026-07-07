"""Read-only safeguards for in-memory graph access."""

from __future__ import annotations

from collections.abc import Callable, Generator
from contextlib import contextmanager
from typing import TypeVar

import networkx as nx

from app.graph.exceptions import GraphReadMutationError

T = TypeVar("T")


@contextmanager
def read_only_graph(graph: nx.MultiDiGraph, operation: str) -> Generator[nx.MultiDiGraph, None, None]:
    """Ensure a graph operation does not change node or edge counts."""
    node_count = graph.number_of_nodes()
    edge_count = graph.number_of_edges()
    yield graph
    if graph.number_of_nodes() != node_count or graph.number_of_edges() != edge_count:
        raise GraphReadMutationError(
            f"{operation} mutated the active graph "
            f"(nodes {node_count}->{graph.number_of_nodes()}, "
            f"edges {edge_count}->{graph.number_of_edges()})."
        )


def with_read_only_graph(operation: str, graph_getter: Callable[[], nx.MultiDiGraph]) -> Callable:
    """Decorator ensuring a service method does not mutate the active graph."""

    def decorator(method: Callable[..., T]) -> Callable[..., T]:
        def wrapper(*args, **kwargs) -> T:
            graph = graph_getter()
            with read_only_graph(graph, operation):
                return method(*args, **kwargs)

        return wrapper

    return decorator
