"""Road API response schema."""

from pydantic import BaseModel, Field


class RoadResponse(BaseModel):
    """Public road DTO returned by the API."""

    road_id: str = Field(..., description="Unique road identifier")
    road_name: str = Field(..., description="Official road name")
    district: str = Field(..., description="District within North Riyadh")
    length_km: float = Field(..., ge=0, description="Road length in kilometers")
    lanes: int = Field(..., ge=1, description="Number of traffic lanes")
    surface_age_years: int = Field(..., ge=0, description="Age of road surface in years")
    last_maintenance: str = Field(..., description="Date of last maintenance (ISO 8601)")
    road_type: str = Field(
        ..., description="Road classification (arterial, collector, local, highway)"
    )
