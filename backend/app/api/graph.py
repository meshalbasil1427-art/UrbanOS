"""Graph API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from starlette.concurrency import run_in_threadpool

from app.core.dependencies import get_graph_query_service, get_graph_registry_service
from app.graph.exceptions import GraphConstructionError, GraphNotAvailableError
from app.schemas.graph import (
    GraphEdgeResponse,
    GraphNeighborResponse,
    GraphPathResponse,
    GraphRebuildResponse,
    GraphStatsResponse,
    GraphSubgraphResponse,
    GraphValidationReport,
)
from app.services.graph_query import GraphQueryService
from app.services.graph_registry import GraphRegistryService

router = APIRouter(tags=["graph"])


@router.get("/graph/stats", response_model=GraphStatsResponse)
async def graph_stats(
    service: GraphQueryService = Depends(get_graph_query_service),
) -> GraphStatsResponse:
    """Return aggregate statistics for the active knowledge graph."""
    try:
        return await run_in_threadpool(service.get_graph_stats)
    except GraphNotAvailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc


@router.get("/graph/validate", response_model=GraphValidationReport)
async def graph_validate(
    registry: GraphRegistryService = Depends(get_graph_registry_service),
) -> GraphValidationReport:
    """Return a structured validation report for the active graph."""
    try:
        return await run_in_threadpool(registry.validate_active_graph)
    except GraphNotAvailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc


@router.get("/graph/node/{node_id}/neighbors", response_model=GraphNeighborResponse)
async def graph_neighbors(
    node_id: str,
    edge_type: str | None = Query(default=None),
    service: GraphQueryService = Depends(get_graph_query_service),
) -> GraphNeighborResponse:
    """Return undirected neighbors for a node."""
    try:
        return service.get_neighbors(node_id, edge_type=edge_type)
    except GraphNotAvailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc


@router.get("/graph/node/{node_id}/subgraph", response_model=GraphSubgraphResponse)
async def graph_subgraph(
    node_id: str,
    hops: int = Query(default=2, ge=1, le=5),
    service: GraphQueryService = Depends(get_graph_query_service),
) -> GraphSubgraphResponse:
    """Return an undirected ego subgraph within N hops."""
    try:
        return service.get_subgraph(node_id, hops=hops)
    except GraphNotAvailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc


@router.get("/graph/path", response_model=GraphPathResponse)
async def graph_path(
    source: str = Query(..., alias="source"),
    target: str = Query(..., alias="target"),
    directed: bool = Query(default=False),
    service: GraphQueryService = Depends(get_graph_query_service),
) -> GraphPathResponse:
    """Return the shortest path between two nodes."""
    try:
        return service.shortest_path(source, target, directed=directed)
    except GraphNotAvailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc


@router.get("/graph/edges/{edge_type}", response_model=list[GraphEdgeResponse])
async def graph_edges_by_type(
    edge_type: str,
    service: GraphQueryService = Depends(get_graph_query_service),
) -> list[GraphEdgeResponse]:
    """Return all edges of a given type."""
    try:
        return service.get_edges_by_type(edge_type)
    except GraphNotAvailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc


@router.post("/graph/rebuild", response_model=GraphRebuildResponse)
async def graph_rebuild(
    registry: GraphRegistryService = Depends(get_graph_registry_service),
) -> GraphRebuildResponse:
    """Rebuild and atomically activate the knowledge graph."""
    try:
        report = await registry.rebuild()
    except GraphConstructionError as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)) from exc

    return GraphRebuildResponse(message="Graph rebuilt successfully.", validation=report)
