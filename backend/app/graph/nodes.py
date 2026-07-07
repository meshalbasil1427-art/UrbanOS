"""Typed graph node schemas."""

from pydantic import BaseModel, Field

from app.graph.constants import (
    NODE_TYPE_COMPLAINT,
    NODE_TYPE_DISTRICT,
    NODE_TYPE_FACILITY,
    NODE_TYPE_PROJECT,
    NODE_TYPE_ROAD,
    NODE_TYPE_TRAFFIC,
)


class RoadNode(BaseModel):
    node_id: str
    node_type: str = NODE_TYPE_ROAD
    road_id: str
    road_name: str
    district: str
    road_type: str
    length_km: float = Field(..., ge=0)
    lanes: int = Field(..., ge=1)
    surface_age_years: int | None = Field(default=None, ge=0)
    last_maintenance: str | None = None


class ProjectNode(BaseModel):
    node_id: str
    node_type: str = NODE_TYPE_PROJECT
    project_id: str
    road_id: str
    agency: str
    project_type: str
    planned_start: str
    planned_end: str
    priority: str
    status: str


class ComplaintNode(BaseModel):
    node_id: str
    node_type: str = NODE_TYPE_COMPLAINT
    complaint_id: str
    road_id: str
    category: str
    severity: str
    status: str
    date: str


class FacilityNode(BaseModel):
    node_id: str
    node_type: str = NODE_TYPE_FACILITY
    facility_id: str
    road_id: str
    facility_name: str
    facility_type: str
    distance_m: int = Field(..., ge=0)


class TrafficRecordNode(BaseModel):
    node_id: str
    node_type: str = NODE_TYPE_TRAFFIC
    road_id: str
    hour: int = Field(..., ge=0, le=23)
    traffic_volume: int = Field(..., ge=0)
    average_speed: float = Field(..., ge=0)
    congestion_level: str


class DistrictNode(BaseModel):
    node_id: str
    node_type: str = NODE_TYPE_DISTRICT
    district_name: str
