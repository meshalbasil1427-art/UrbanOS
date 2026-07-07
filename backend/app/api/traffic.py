"""Traffic dataset endpoints."""

from fastapi import APIRouter, Depends

from app.api.helpers import fetch_all_as_dtos
from app.core.dependencies import get_traffic_service
from app.schemas.traffic import TrafficRecordResponse
from app.services.traffic_service import TrafficService

router = APIRouter(tags=["traffic"])


@router.get("/traffic", response_model=list[TrafficRecordResponse])
async def list_traffic(
    service: TrafficService = Depends(get_traffic_service),
) -> list[TrafficRecordResponse]:
    """Return all traffic observations in the North Riyadh dataset."""
    return await fetch_all_as_dtos(service.list_all(), TrafficRecordResponse)
