"""Facility API response schema."""

from pydantic import BaseModel, Field


class FacilityResponse(BaseModel):
    """Public facility DTO returned by the API."""

    facility_id: str = Field(..., description="Unique facility identifier")
    road_id: str = Field(..., description="Foreign key to roads.road_id")
    facility_name: str = Field(..., description="Official facility name")
    facility_type: str = Field(..., description="Facility type")
    distance_m: int = Field(..., ge=0, description="Distance from road centerline in meters")
