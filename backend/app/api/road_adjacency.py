"""Road adjacency dataset endpoints."""

from fastapi import APIRouter, Depends

from app.api.helpers import fetch_all_as_dtos
from app.core.dependencies import get_road_adjacency_service
from app.schemas.road_adjacency import RoadAdjacencyResponse
from app.services.road_adjacency_service import RoadAdjacencyService

router = APIRouter(tags=["road-adjacency"])


@router.get("/road-adjacency", response_model=list[RoadAdjacencyResponse])
async def list_road_adjacency(
    service: RoadAdjacencyService = Depends(get_road_adjacency_service),
) -> list[RoadAdjacencyResponse]:
    """Return all road adjacency links in the North Riyadh dataset."""
    return await fetch_all_as_dtos(service.list_all(), RoadAdjacencyResponse)
