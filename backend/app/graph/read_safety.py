"""Read-only safeguards for in-memory graph access."""

from __future__ import annotations

import threading
from collections.abc import Callable, Generator
from contextlib import contextmanager
from typing import TypeVar

import networkx as nx

from app.graph.exceptions import GraphReadMutationError

T = TypeVar("T")

_guard_state = threading.local()


def _guarded_graph_ids() -> set[int]:
    ids = getattr(_guard_state, "graph_ids", None)
    if ids is None:
        ids = set()
        _guard_state.graph_ids = ids
    return ids


@contextmanager
def read_only_graph(graph: nx.MultiDiGraph, operation: str) -> Generator[nx.MultiDiGraph, None, None]:
    """Ensure a graph operation does not change node or edge counts.

    Performance note (P1-RX Commit P): MultiDiGraph.number_of_edges() is
    O(V) (it sums per-node degree), not O(1). Service methods nest this
    guard heavily — a single decision/overview request entered it tens of
    thousands of times, spending most of its wall time re-counting edges
    on the same unchanged graph object. The outermost guard for a given
    graph object still performs the full before/after check and covers
    every nested call beneath it, so a nested call on the *same* graph
    object skips the redundant re-check rather than skipping safety.
    """
    graph_id = id(graph)
    guarded_ids = _guarded_graph_ids()
    if graph_id in guarded_ids:
        yield graph
        return

    node_count = graph.number_of_nodes()
    edge_count = graph.number_of_edges()
    guarded_ids.add(graph_id)
    try:
        yield graph
    finally:
        guarded_ids.discard(graph_id)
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
