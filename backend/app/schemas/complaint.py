"""Complaint API response schema."""

from pydantic import BaseModel, Field


class ComplaintResponse(BaseModel):
    """Public complaint DTO returned by the API."""

    complaint_id: str = Field(..., description="Unique complaint identifier")
    road_id: str = Field(..., description="Foreign key to roads.road_id")
    date: str = Field(..., description="Complaint submission date (ISO 8601)")
    category: str = Field(..., description="Complaint category")
    severity: str = Field(..., description="Severity level")
    status: str = Field(..., description="Current complaint status")
