"""Urban Knowledge Graph tests."""

import networkx as nx
import pytest

from app.core.dependencies import get_graph_registry_service
from app.graph.constants import (
    EDGE_ADJACENT_TO,
    EDGE_LOCATED_ON,
    EDGE_NEAR_FACILITY,
    EDGE_OVERLAPS_WITH,
    EDGE_REPORTED_ON,
    EDGE_TRAFFIC_OBSERVED_ON,
    EDGE_WITHIN_DISTRICT,
    NODE_TYPE_COMPLAINT,
    NODE_TYPE_DISTRICT,
    NODE_TYPE_FACILITY,
    NODE_TYPE_PROJECT,
    NODE_TYPE_ROAD,
    NODE_TYPE_TRAFFIC,
    SEVERITY_CRITICAL,
)
from app.graph.exceptions import GraphConstructionError
from app.graph.ids import project_node_id, road_node_id, traffic_node_id
from app.graph.store import GraphStore
from app.models.road_adjacency import RoadAdjacency
from app.services.graph_construction import GraphConstructionService
from app.services.graph_query import GraphQueryService
from app.services.graph_validation import GraphValidationService
from app.core.dependencies import (
    get_complaint_service,
    get_facility_service,
    get_graph_construction_service,
    get_project_service,
    get_road_adjacency_service,
    get_road_service,
    get_traffic_service,
)


@pytest.fixture
async def built_graph(client):
    """Ensure the application lifespan has built the graph."""
    response = await client.get("/api/graph/stats")
    assert response.status_code == 200
    return response.json()


@pytest.mark.asyncio
async def test_graph_builds_successfully(built_graph):
    assert built_graph["node_count"] > 0
    assert built_graph["edge_count"] > 0


@pytest.mark.asyncio
async def test_graph_contains_expected_node_types(built_graph):
    node_types = set(built_graph["node_types"].keys())
    assert {
        NODE_TYPE_ROAD,
        NODE_TYPE_PROJECT,
        NODE_TYPE_COMPLAINT,
        NODE_TYPE_FACILITY,
        NODE_TYPE_TRAFFIC,
        NODE_TYPE_DISTRICT,
    }.issubset(node_types)


@pytest.mark.asyncio
async def test_graph_contains_expected_edge_types(client):
    edge_types = {
        EDGE_WITHIN_DISTRICT,
        EDGE_LOCATED_ON,
        EDGE_REPORTED_ON,
        EDGE_NEAR_FACILITY,
        EDGE_TRAFFIC_OBSERVED_ON,
        EDGE_ADJACENT_TO,
        EDGE_OVERLAPS_WITH,
    }
    for edge_type in edge_types:
        response = await client.get(f"/api/graph/edges/{edge_type}")
        assert response.status_code == 200
        assert isinstance(response.json(), list)
        assert len(response.json()) > 0


@pytest.mark.asyncio
async def test_graph_validation_reports_no_critical_orphans(client):
    response = await client.get("/api/graph/validate")
    assert response.status_code == 200
    payload = response.json()
    critical_orphans = [
        issue
        for issue in payload["issues"]
        if issue["severity"] == SEVERITY_CRITICAL and issue["code"] == "ORPHAN_NODE"
    ]
    assert critical_orphans == []


def test_graph_validation_detects_broken_fixture():
    graph = nx.MultiDiGraph()
    graph.add_node("road:R999", node_type=NODE_TYPE_ROAD, road_id="R999", district="X")
    report = GraphValidationService().validate(graph)
    assert report.is_valid is False
    assert any(issue.code == "ORPHAN_NODE" for issue in report.issues)


@pytest.mark.asyncio
async def test_graph_query_endpoints_return_json(client, built_graph):
    road_node = road_node_id("R001")
    endpoints = [
        "/api/graph/stats",
        "/api/graph/validate",
        f"/api/graph/node/{road_node}/neighbors",
        f"/api/graph/node/{road_node}/subgraph?hops=2",
        f"/api/graph/path?source={road_node}&target={road_node_id('R002')}",
        f"/api/graph/edges/{EDGE_LOCATED_ON}",
    ]
    for endpoint in endpoints:
        response = await client.get(endpoint)
        assert response.status_code == 200
        assert response.headers["content-type"].startswith("application/json")


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "path",
    [
        "/health",
        "/api/roads",
        "/api/projects",
        "/api/complaints",
        "/api/facilities",
        "/api/traffic",
        "/api/road-adjacency",
    ],
)
async def test_existing_endpoints_still_work(client, path):
    response = await client.get(path)
    assert response.status_code == 200


def test_road_adjacency_integrity_rejects_invalid_target(monkeypatch):
    from app.core.exceptions import DataIntegrityError
    from app.models.road import Road
    from app.models.road_adjacency import RoadAdjacency
    from app.services.data_integrity import DataIntegrityService

    def fake_load(filename: str, model: type):
        if filename == "roads.csv":
            return [
                Road(
                    road_id="R001",
                    road_name="Test",
                    district="Al Narjis",
                    length_km=1.0,
                    lanes=2,
                    surface_age_years=1,
                    last_maintenance="2025-01-01",
                    road_type="local",
                )
            ]
        if filename == "road_adjacency.csv":
            return [
                RoadAdjacency(
                    source_road_id="R001",
                    target_road_id="R404",
                    connection_type="link",
                    distance_m=100,
                )
            ]
        return []

    monkeypatch.setattr("app.services.data_integrity.load_csv_records", fake_load)

    with pytest.raises(DataIntegrityError) as exc_info:
        DataIntegrityService().validate_all()

    assert exc_info.value.dataset_name == "road_adjacency.csv"


@pytest.mark.asyncio
async def test_traffic_node_ids_do_not_collide():
    construction = GraphConstructionService(
        road_service=get_road_service(),
        project_service=get_project_service(),
        complaint_service=get_complaint_service(),
        facility_service=get_facility_service(),
        traffic_service=get_traffic_service(),
        road_adjacency_service=get_road_adjacency_service(),
    )
    graph = await construction.build_graph()
    traffic_nodes = [
        node_id
        for node_id, attrs in graph.nodes(data=True)
        if attrs.get("node_type") == NODE_TYPE_TRAFFIC
    ]
    assert len(traffic_nodes) == len(set(traffic_nodes))


@pytest.mark.asyncio
async def test_overlaps_with_edges_are_reciprocal(client):
    response = await client.get(f"/api/graph/edges/{EDGE_OVERLAPS_WITH}")
    edges = response.json()
    edge_pairs = {(edge["source_node_id"], edge["target_node_id"]) for edge in edges}
    for source, target in list(edge_pairs):
        assert (target, source) in edge_pairs


@pytest.mark.asyncio
async def test_adjacent_to_edges_are_reciprocal(client):
    response = await client.get(f"/api/graph/edges/{EDGE_ADJACENT_TO}")
    edges = response.json()
    edge_pairs = {(edge["source_node_id"], edge["target_node_id"]) for edge in edges}
    assert len(edges) == 22
    assert len(edge_pairs) == len(edges)
    for source, target in list(edge_pairs):
        assert (target, source) in edge_pairs


def test_adjacency_normalization_collapses_forward_reverse_and_duplicate_rows():
    construction = get_graph_construction_service()
    records = [
        RoadAdjacency(
            source_road_id="R001",
            target_road_id="R002",
            connection_type="arterial_link",
            distance_m=320,
        ),
        RoadAdjacency(
            source_road_id="R002",
            target_road_id="R001",
            connection_type="arterial_connector",
            distance_m=320,
        ),
        RoadAdjacency(
            source_road_id="R001",
            target_road_id="R002",
            connection_type="arterial_link",
            distance_m=320,
        ),
    ]

    normalized = construction._normalize_adjacency_records(records)
    assert len(normalized) == 1
    assert normalized[0].source_road_id == "R001"
    assert normalized[0].target_road_id == "R002"
    assert normalized[0].connection_type == "arterial_connector"

    graph = nx.MultiDiGraph()
    graph.add_node(road_node_id("R001"))
    graph.add_node(road_node_id("R002"))
    construction._add_adjacency_edges(graph, {"R001", "R002"}, normalized[0])

    assert graph.number_of_edges() == 2
    assert len(graph.get_edge_data(road_node_id("R001"), road_node_id("R002"))) == 1
    assert len(graph.get_edge_data(road_node_id("R002"), road_node_id("R001"))) == 1

    query = GraphQueryService(GraphStore.instance())
    assert query.shortest_path(
        road_node_id("R001"),
        road_node_id("R002"),
        directed=True,
        graph_snapshot=graph,
    ).exists
    assert query.shortest_path(
        road_node_id("R002"),
        road_node_id("R001"),
        directed=True,
        graph_snapshot=graph,
    ).exists


@pytest.mark.asyncio
async def test_adjacency_api_preserves_curated_source_rows(client):
    response = await client.get("/api/road-adjacency")
    assert response.status_code == 200
    rows = response.json()
    assert len(rows) == 14
    assert any(
        row["source_road_id"] == "R002" and row["target_road_id"] == "R009"
        for row in rows
    )
    assert any(
        row["source_road_id"] == "R009" and row["target_road_id"] == "R002"
        for row in rows
    )


@pytest.mark.asyncio
async def test_graph_registry_rebuild_is_atomic_on_failure(monkeypatch):
    registry = get_graph_registry_service()
    await registry.rebuild()

    store = GraphStore.instance()
    original_graph = store.get_active_graph()
    original_node_count = original_graph.number_of_nodes()

    async def failing_build():
        raise GraphConstructionError("Simulated fatal graph construction failure.")

    construction = get_graph_construction_service()
    monkeypatch.setattr(construction, "build_graph", failing_build)
    registry._construction_service = construction

    with pytest.raises(GraphConstructionError):
        await registry.rebuild()

    assert store.get_active_graph().number_of_nodes() == original_node_count


@pytest.mark.asyncio
async def test_graph_registry_successful_rebuild_replaces_active_graph():
    registry = get_graph_registry_service()
    await registry.rebuild()
    store = GraphStore.instance()
    before = store.get_active_graph().number_of_edges()
    await registry.rebuild()
    after = store.get_active_graph().number_of_edges()
    assert after == before


@pytest.mark.asyncio
async def test_subgraph_includes_incoming_relationships(client):
    project_node = project_node_id("P001")
    road_node = road_node_id("R001")
    response = await client.get(f"/api/graph/node/{road_node}/subgraph?hops=1")
    payload = response.json()
    node_ids = {node["node_id"] for node in payload["nodes"]}
    assert project_node in node_ids


@pytest.mark.asyncio
async def test_neighbors_include_incoming_relationships(client):
    road_node = road_node_id("R001")
    project_node = project_node_id("P001")
    response = await client.get(f"/api/graph/node/{road_node}/neighbors")
    payload = response.json()
    neighbor_ids = {neighbor["node_id"] for neighbor in payload["neighbors"]}
    assert project_node in neighbor_ids


def test_traffic_node_id_format_has_no_date_column():
    assert traffic_node_id("R001", 8) == "traffic:R001:8"
