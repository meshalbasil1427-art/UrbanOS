"""Complaint dataset endpoints."""

from fastapi import APIRouter, Depends

from app.api.helpers import fetch_all_as_dtos
from app.core.dependencies import get_complaint_service
from app.schemas.complaint import ComplaintResponse
from app.services.complaint_service import ComplaintService

router = APIRouter(tags=["complaints"])


@router.get("/complaints", response_model=list[ComplaintResponse])
async def list_complaints(
    service: ComplaintService = Depends(get_complaint_service),
) -> list[ComplaintResponse]:
    """Return all citizen complaints in the North Riyadh dataset."""
    return await fetch_all_as_dtos(service.list_all(), ComplaintResponse)
