"""Phase 3.5 pre-URI hardening tests."""

import ast
import inspect

import pytest

from app.core.dependencies import get_graph_query_service, get_graph_registry_service
from app.graph.ids import road_node_id
from app.graph.store import GraphStore
from app.schemas import graph as graph_schemas
from app.services import graph_validation as graph_validation_service


def test_graph_validation_issue_defined_in_schemas():
    assert graph_schemas.GraphValidationIssue.__module__ == "app.schemas.graph"


def test_graph_validation_report_defined_in_schemas():
    assert graph_schemas.GraphValidationReport.__module__ == "app.schemas.graph"


def test_schemas_graph_does_not_import_services():
    source = inspect.getsource(graph_schemas)
    assert "app.services" not in source


def test_graph_validation_service_imports_schemas():
    source = inspect.getsource(graph_validation_service)
    assert "from app.schemas.graph import GraphValidationIssue, GraphValidationReport" in source


@pytest.mark.asyncio
async def test_graph_validate_endpoint_response_shape(client):
    response = await client.get("/api/graph/validate")
    assert response.status_code == 200
    payload = response.json()
    assert set(payload.keys()) == {"is_valid", "issue_count", "issues"}
    if payload["issues"]:
        assert set(payload["issues"][0].keys()) == {
            "severity",
            "code",
            "message",
            "node_id",
            "edge_id",
        }


@pytest.mark.asyncio
async def test_graph_rebuild_still_works(client):
    response = await client.post("/api/graph/rebuild")
    assert response.status_code == 200
    payload = response.json()
    assert payload["message"] == "Graph rebuilt successfully."
    assert "validation" in payload


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("GET", "/api/graph/stats"),
        ("GET", "/api/graph/validate"),
        ("GET", f"/api/graph/node/{road_node_id('R001')}/neighbors"),
        ("GET", f"/api/graph/node/{road_node_id('R001')}/subgraph?hops=2"),
        (
            "GET",
            f"/api/graph/path?source={road_node_id('R001')}&target={road_node_id('R002')}&directed=false",
        ),
        ("GET", "/api/graph/edges/LOCATED_ON"),
    ],
)
async def test_graph_read_operations_do_not_mutate_graph(client, method, path):
    store = GraphStore.instance()
    graph = store.get_active_graph()
    before_nodes = graph.number_of_nodes()
    before_edges = graph.number_of_edges()

    response = await client.request(method, path)
    assert response.status_code == 200

    after_graph = store.get_active_graph()
    assert after_graph.number_of_nodes() == before_nodes
    assert after_graph.number_of_edges() == before_edges


def test_graph_query_and_validation_services_import_read_only_guard():
    query_source = inspect.getsource(get_graph_query_service().__class__)
    validation_source = inspect.getsource(graph_validation_service.GraphValidationService)
    assert "read_only_graph" in query_source
    assert "read_only_graph" in validation_source


def test_no_circular_import_between_schemas_and_graph_validation_service():
    tree = ast.parse(inspect.getsource(graph_schemas))
    imports = {
        node.names[0].name
        for node in ast.walk(tree)
        if isinstance(node, ast.ImportFrom) and node.module
    }
    assert "graph_validation" not in str(imports)
