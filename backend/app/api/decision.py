"""Municipal Decision Support Layer API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from starlette.concurrency import run_in_threadpool

from app.core.config import settings
from app.core.dependencies import get_decision_support_service
from app.graph.exceptions import (
    UIIProjectNotFoundError,
    UOIPairGatedOutError,
    UOIProjectNotFoundError,
    UOISelfPairError,
    URIRoadNotFoundError,
)
from app.schemas.decision import (
    CoordinationDecisionInsight,
    DecisionOverviewResponse,
    ProjectDecisionInsight,
    RoadDecisionInsight,
)
from app.services.decision_support_service import DecisionSupportService

router = APIRouter(tags=["decision"])


@router.get("/decision/project/{project_id}", response_model=ProjectDecisionInsight)
async def get_project_decision(
    project_id: str,
    service: DecisionSupportService = Depends(get_decision_support_service),
) -> ProjectDecisionInsight:
    """Return municipal review flags for one infrastructure project."""
    try:
        return await run_in_threadpool(
            service.get_project_decision_insight,
            project_id,
            settings.model_reference_date,
        )
    except UIIProjectNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.get("/decision/road/{road_id}", response_model=RoadDecisionInsight)
async def get_road_decision(
    road_id: str,
    service: DecisionSupportService = Depends(get_decision_support_service),
) -> RoadDecisionInsight:
    """Return municipal review flags for one road segment."""
    try:
        return await run_in_threadpool(
            service.get_road_decision_insight, road_id, settings.model_reference_date
        )
    except URIRoadNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.get("/decision/coordination", response_model=CoordinationDecisionInsight)
async def get_coordination_decision(
    project_a: str = Query(..., description="First project identifier"),
    project_b: str = Query(..., description="Second project identifier"),
    service: DecisionSupportService = Depends(get_decision_support_service),
) -> CoordinationDecisionInsight:
    """Return municipal review flags for one project pair."""
    try:
        return await run_in_threadpool(
            service.get_coordination_decision_insight,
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


@router.get("/decision/overview", response_model=DecisionOverviewResponse)
async def get_decision_overview(
    service: DecisionSupportService = Depends(get_decision_support_service),
) -> DecisionOverviewResponse:
    """Return municipal review flags across projects, roads, and coordination pairs."""
    return await run_in_threadpool(
        service.get_decision_overview, settings.model_reference_date
    )
