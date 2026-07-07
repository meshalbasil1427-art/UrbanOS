"""UII API endpoints."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from starlette.concurrency import run_in_threadpool

from app.core.dependencies import get_uii_calculation_service
from app.graph.exceptions import UIIProjectNotFoundError, UIIProjectNoAffectedRoadsError
from app.schemas.uii import UIIAllResponse, UIIResult
from app.services.uii_calculation_service import UIICalculationService

router = APIRouter(tags=["uii"])


@router.get("/uii/project/{project_id}", response_model=UIIResult)
async def get_uii_for_project(
    project_id: str,
    service: UIICalculationService = Depends(get_uii_calculation_service),
) -> UIIResult:
    """Return the Urban Impact Index for a single infrastructure project."""
    try:
        return await run_in_threadpool(
            service.calculate_uii_for_project, project_id, date.today()
        )
    except UIIProjectNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except UIIProjectNoAffectedRoadsError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
        ) from exc


@router.get("/uii/all", response_model=UIIAllResponse)
async def get_uii_all(
    service: UIICalculationService = Depends(get_uii_calculation_service),
) -> UIIAllResponse:
    """Return the Urban Impact Index for all infrastructure projects."""
    return await run_in_threadpool(service.calculate_uii_all, date.today())
