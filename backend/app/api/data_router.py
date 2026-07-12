"""Data layer API router aggregation."""

from fastapi import APIRouter

from app.api import (
    complaints,
    decision,
    facilities,
    geo,
    graph,
    meta,
    projects,
    road_adjacency,
    roads,
    traffic,
    uii,
    uoi,
    uri,
)

data_router = APIRouter()
data_router.include_router(roads.router)
data_router.include_router(projects.router)
data_router.include_router(complaints.router)
data_router.include_router(facilities.router)
data_router.include_router(traffic.router)
data_router.include_router(road_adjacency.router)
data_router.include_router(graph.router)
data_router.include_router(uri.router)
data_router.include_router(uii.router)
data_router.include_router(uoi.router)
data_router.include_router(decision.router)
data_router.include_router(geo.router)
data_router.include_router(meta.router)
