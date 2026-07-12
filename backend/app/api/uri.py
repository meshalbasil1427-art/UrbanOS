"""URI API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from starlette.concurrency import run_in_threadpool

from app.core.config import settings
from app.core.dependencies import get_uri_calculation_service
from app.graph.exceptions import URIRoadNotFoundError
from app.schemas.uri import URIAllResponse, URIResult
from app.services.uri_calculation_service import URICalculationService

router = APIRouter(tags=["uri"])


@router.get("/uri/road/{road_id}", response_model=URIResult)
async def get_uri_for_road(
    road_id: str,
    service: URICalculationService = Depends(get_uri_calculation_service),
) -> URIResult:
    """Return the Urban Reliability Index for a single road."""
    try:
        return await run_in_threadpool(
            service.calculate_uri_for_road, road_id, settings.model_reference_date
        )
    except URIRoadNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.get("/uri/all", response_model=URIAllResponse)
async def get_uri_all(
    service: URICalculationService = Depends(get_uri_calculation_service),
) -> URIAllResponse:
    """Return the Urban Reliability Index for all roads."""
    return await run_in_threadpool(
        service.calculate_uri_all, settings.model_reference_date
    )
