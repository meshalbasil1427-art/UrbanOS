"""Project API response schema."""

from pydantic import BaseModel, Field


class ProjectResponse(BaseModel):
    """Public project DTO returned by the API."""

    project_id: str = Field(..., description="Unique project identifier")
    road_id: str = Field(..., description="Foreign key to roads.road_id")
    agency: str = Field(..., description="Responsible agency")
    project_type: str = Field(..., description="Type of infrastructure work")
    planned_start: str = Field(..., description="Planned start date (ISO 8601)")
    planned_end: str = Field(..., description="Planned end date (ISO 8601)")
    priority: str = Field(..., description="Project priority level")
    status: str = Field(..., description="Current project status")
    estimated_cost: int = Field(..., ge=0, description="Estimated cost in SAR")
