from pydantic import BaseModel, Field


class Facility(BaseModel):
    """Domain model representing a critical facility adjacent to a road."""

    facility_id: str = Field(..., description="Unique facility identifier")
    road_id: str = Field(..., description="Foreign key to roads.road_id")
    facility_name: str = Field(..., description="Official facility name")
    facility_type: str = Field(
        ..., description="Facility type (hospital, school, fire_station, police, mosque)"
    )
    distance_m: int = Field(..., ge=0, description="Distance from road centerline in meters")
