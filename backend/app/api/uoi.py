"""UOI API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from starlette.concurrency import run_in_threadpool

from app.core.config import settings
from app.core.dependencies import get_uoi_calculation_service
from app.graph.exceptions import (
    UOIPairGatedOutError,
    UOIProjectNotFoundError,
    UOISelfPairError,
)
from app.schemas.uoi import UOIAllResponse, UOICandidatesResponse, UOIPairResult
from app.services.uoi_calculation_service import UOICalculationService

router = APIRouter(tags=["uoi"])


@router.get("/uoi/pair", response_model=UOIPairResult)
async def get_uoi_pair(
    project_a: str = Query(..., description="First project identifier"),
    project_b: str = Query(..., description="Second project identifier"),
    service: UOICalculationService = Depends(get_uoi_calculation_service),
) -> UOIPairResult:
    """Return the coordination opportunity index for one project pair."""
    try:
        return await run_in_threadpool(
            service.calculate_uoi_pair,
            project_a,
            project_b,
            settings.model_reference_date,
        )
    except UOIProjectNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except UOISelfPairError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc
    except UOIPairGatedOutError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc


@router.get("/uoi/project/{project_id}/candidates", response_model=UOICandidatesResponse)
async def get_uoi_candidates_for_project(
    project_id: str,
    top_n: int = Query(5, ge=1, le=50),
    service: UOICalculationService = Depends(get_uoi_calculation_service),
) -> UOICandidatesResponse:
    """Return top pairwise coordination opportunities for one project."""
    try:
        return await run_in_threadpool(
            service.get_candidates_for_project,
            project_id,
            top_n,
            settings.model_reference_date,
        )
    except UOIProjectNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.get("/uoi/all", response_model=UOIAllResponse)
async def get_uoi_all(
    service: UOICalculationService = Depends(get_uoi_calculation_service),
) -> UOIAllResponse:
    """Return coordination opportunity scores for all gated-in project pairs."""
    return await run_in_threadpool(
        service.calculate_uoi_all, settings.model_reference_date
    )
