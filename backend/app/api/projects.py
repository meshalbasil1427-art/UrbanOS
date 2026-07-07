"""Project dataset endpoints."""

from fastapi import APIRouter, Depends

from app.api.helpers import fetch_all_as_dtos
from app.core.dependencies import get_project_service
from app.schemas.project import ProjectResponse
from app.services.project_service import ProjectService

router = APIRouter(tags=["projects"])


@router.get("/projects", response_model=list[ProjectResponse])
async def list_projects(
    service: ProjectService = Depends(get_project_service),
) -> list[ProjectResponse]:
    """Return all infrastructure projects in the North Riyadh dataset."""
    return await fetch_all_as_dtos(service.list_all(), ProjectResponse)
