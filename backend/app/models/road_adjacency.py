from pydantic import BaseModel, Field


class RoadAdjacency(BaseModel):
    """Domain model representing an adjacency link between two roads."""

    source_road_id: str = Field(..., description="Origin road identifier")
    target_road_id: str = Field(..., description="Destination road identifier")
    connection_type: str = Field(..., description="Type of road connection")
    distance_m: int = Field(..., ge=0, description="Distance between roads in meters")
