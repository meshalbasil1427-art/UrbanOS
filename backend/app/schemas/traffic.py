"""Traffic API response schema."""

from pydantic import BaseModel, Field


class TrafficRecordResponse(BaseModel):
    """Public traffic observation DTO returned by the API."""

    road_id: str = Field(..., description="Foreign key to roads.road_id")
    hour: int = Field(..., ge=0, le=23, description="Hour of day (0-23)")
    traffic_volume: int = Field(..., ge=0, description="Vehicle count per hour")
    average_speed: float = Field(..., ge=0, description="Average speed in km/h")
    congestion_level: str = Field(..., description="Congestion classification")
