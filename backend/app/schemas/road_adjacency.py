"""Road adjacency API response schema."""

from pydantic import BaseModel, Field


class RoadAdjacencyResponse(BaseModel):
    """Public road adjacency DTO returned by the API."""

    source_road_id: str = Field(..., description="Origin road identifier")
    target_road_id: str = Field(..., description="Destination road identifier")
    connection_type: str = Field(..., description="Type of road connection")
    distance_m: int = Field(..., ge=0, description="Distance between roads in meters")
