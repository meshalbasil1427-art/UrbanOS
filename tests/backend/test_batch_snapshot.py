"""Batch graph snapshot consistency tests."""

from datetime import date
from unittest.mock import patch

import networkx as nx
import pytest

from app.core.dependencies import get_uii_calculation_service, get_uri_calculation_service
from app.graph.store import GraphStore


@pytest.fixture
def uii_service():
    return get_uii_calculation_service()


@pytest.fixture
def uri_service():
    return get_uri_calculation_service()


def _make_marker_graph(marker: str) -> nx.MultiDiGraph:
    graph = nx.MultiDiGraph()
    graph.graph["batch_marker"] = marker
    return graph


@pytest.mark.asyncio
async def test_calculate_uri_all_captures_one_graph_snapshot(uri_service, client):
    service = uri_service
    store = GraphStore.instance()
    graph_a = store.get_active_graph()
    graph_b = _make_marker_graph("B")

    get_active_calls = 0

    def tracked_get_active_graph():
        nonlocal get_active_calls
        get_active_calls += 1
        if get_active_calls == 1:
            return graph_a
        return graph_b

    query_graph_ids: list[int] = []
    original_list_road_ids = service._list_road_ids
    original_get_road_attributes = service._get_road_attributes
    original_get_neighbors = service._graph_query.get_neighbors

    def tracked_list_road_ids(graph_snapshot=None):
        graph = graph_snapshot if graph_snapshot is not None else store.get_active_graph()
        query_graph_ids.append(id(graph))
        return original_list_road_ids(graph_snapshot=graph_snapshot)

    def tracked_get_road_attributes(node_id, graph_snapshot=None):
        graph = graph_snapshot if graph_snapshot is not None else store.get_active_graph()
        query_graph_ids.append(id(graph))
        return original_get_road_attributes(node_id, graph_snapshot=graph_snapshot)

    def tracked_get_neighbors(node_id, edge_type=None, graph_snapshot=None):
        graph = graph_snapshot if graph_snapshot is not None else store.get_active_graph()
        query_graph_ids.append(id(graph))
        return original_get_neighbors(node_id, edge_type, graph_snapshot=graph_snapshot)

    with patch.object(store, "get_active_graph", side_effect=tracked_get_active_graph):
        with patch.object(service, "_list_road_ids", side_effect=tracked_list_road_ids):
            with patch.object(
                service, "_get_road_attributes", side_effect=tracked_get_road_attributes
            ):
                with patch.object(
                    service._graph_query, "get_neighbors", side_effect=tracked_get_neighbors
                ):
                    result = service.calculate_uri_all(reference_date=date(2025, 6, 1))

    assert result.count > 0
    assert get_active_calls == 1
    assert query_graph_ids
    assert all(graph_id == id(graph_a) for graph_id in query_graph_ids)


def test_calculate_uii_all_captures_one_graph_snapshot(uii_service):
    service = uii_service
    store = GraphStore.instance()
    graph_a = store.get_active_graph()
    graph_b = _make_marker_graph("B")

    get_active_calls = 0

    def tracked_get_active_graph():
        nonlocal get_active_calls
        get_active_calls += 1
        if get_active_calls == 1:
            return graph_a
        return graph_b

    query_graph_ids: list[int] = []
    original_neighbors = service._graph_query.get_neighbors

    def tracked_get_neighbors(node_id, edge_type=None, graph_snapshot=None):
        graph = graph_snapshot if graph_snapshot is not None else store.get_active_graph()
        query_graph_ids.append(id(graph))
        return original_neighbors(node_id, edge_type, graph_snapshot=graph_snapshot)

    uri_snapshots: list[int] = []
    original_uri = service._uri_service.calculate_uri_for_road

    def tracked_uri_for_road(*args, **kwargs):
        snapshot = kwargs.get("graph_snapshot")
        if snapshot is not None:
            uri_snapshots.append(id(snapshot))
        return original_uri(*args, **kwargs)

    with patch.object(store, "get_active_graph", side_effect=tracked_get_active_graph):
        with patch.object(service._graph_query, "get_neighbors", side_effect=tracked_get_neighbors):
            with patch.object(
                service._uri_service, "calculate_uri_for_road", side_effect=tracked_uri_for_road
            ):
                result = service.calculate_uii_all(reference_date=date(2025, 6, 1))

    assert result.count > 0
    assert get_active_calls == 1
    assert query_graph_ids
    assert all(graph_id == id(graph_a) for graph_id in query_graph_ids)
    assert uri_snapshots
    assert all(graph_id == id(graph_a) for graph_id in uri_snapshots)


def test_independent_batches_capture_local_snapshots(uii_service):
    service = uii_service
    store = GraphStore.instance()
    active_graph = store.get_active_graph()

    captured: list[int] = []

    original_all = service.calculate_uii_all

    def wrapped_calculate_uii_all(reference_date=None):
        snapshot_id = id(store.get_active_graph())
        captured.append(snapshot_id)
        return original_all(reference_date)

    with patch.object(service, "calculate_uii_all", side_effect=wrapped_calculate_uii_all):
        service.calculate_uii_all(reference_date=date(2025, 6, 1))
        service.calculate_uii_all(reference_date=date(2025, 6, 1))

    assert len(captured) == 2
    assert captured[0] == id(active_graph)
    assert captured[1] == id(active_graph)


@pytest.mark.asyncio
async def test_batch_uii_does_not_mutate_graph(client):
    store = GraphStore.instance()
    graph = store.get_active_graph()
    before_nodes = graph.number_of_nodes()
    before_edges = graph.number_of_edges()

    response = await client.get("/api/uii/all")
    assert response.status_code == 200

    assert store.get_active_graph().number_of_nodes() == before_nodes
    assert store.get_active_graph().number_of_edges() == before_edges
