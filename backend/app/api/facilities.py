"""Facility dataset endpoints."""

from fastapi import APIRouter, Depends

from app.api.helpers import fetch_all_as_dtos
from app.core.dependencies import get_facility_service
from app.schemas.facility import FacilityResponse
from app.services.facility_service import FacilityService

router = APIRouter(tags=["facilities"])


@router.get("/facilities", response_model=list[FacilityResponse])
async def list_facilities(
    service: FacilityService = Depends(get_facility_service),
) -> list[FacilityResponse]:
    """Return all critical facilities in the North Riyadh dataset."""
    return await fetch_all_as_dtos(service.list_all(), FacilityResponse)
