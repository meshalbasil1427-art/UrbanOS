"""Atomic in-memory graph holder."""

from __future__ import annotations

import threading

import networkx as nx

from app.graph.exceptions import GraphNotAvailableError


class GraphStore:
    """Thread-safe singleton holder for the active NetworkX graph."""

    _instance: GraphStore | None = None
    _instance_lock = threading.Lock()

    def __init__(self) -> None:
        self._graph: nx.MultiDiGraph | None = None
        self._lock = threading.RLock()

    @classmethod
    def instance(cls) -> GraphStore:
        with cls._instance_lock:
            if cls._instance is None:
                cls._instance = cls()
            return cls._instance

    def get_active_graph(self) -> nx.MultiDiGraph:
        """Return the currently active graph."""
        with self._lock:
            if self._graph is None:
                raise GraphNotAvailableError("Graph has not been built yet.")
            return self._graph

    def has_active_graph(self) -> bool:
        """Return whether an active graph is available."""
        with self._lock:
            return self._graph is not None

    def swap_graph(self, new_graph: nx.MultiDiGraph) -> None:
        """Atomically replace the active graph reference."""
        with self._lock:
            self._graph = new_graph

    def clear_for_tests(self) -> None:
        """Reset the active graph. Intended for tests only."""
        with self._lock:
            self._graph = None
