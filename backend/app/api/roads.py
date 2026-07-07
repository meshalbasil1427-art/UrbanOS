"""Road dataset endpoints."""

from fastapi import APIRouter, Depends

from app.api.helpers import fetch_all_as_dtos
from app.core.dependencies import get_road_service
from app.schemas.road import RoadResponse
from app.services.road_service import RoadService

router = APIRouter(tags=["roads"])


@router.get("/roads", response_model=list[RoadResponse])
async def list_roads(
    service: RoadService = Depends(get_road_service),
) -> list[RoadResponse]:
    """Return all road segments in the North Riyadh dataset."""
    return await fetch_all_as_dtos(service.list_all(), RoadResponse)
