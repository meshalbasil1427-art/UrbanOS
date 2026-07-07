"""Typed graph edge schemas."""

from pydantic import BaseModel, Field

from app.graph.constants import (
    EDGE_ADJACENT_TO,
    EDGE_LOCATED_ON,
    EDGE_NEAR_FACILITY,
    EDGE_OVERLAPS_WITH,
    EDGE_REPORTED_ON,
    EDGE_TRAFFIC_OBSERVED_ON,
    EDGE_WITHIN_DISTRICT,
)


class GraphEdge(BaseModel):
    """Base graph edge attributes."""

    edge_type: str
    source_node_id: str
    target_node_id: str


class WithinDistrictEdge(GraphEdge):
    edge_type: str = EDGE_WITHIN_DISTRICT


class LocatedOnEdge(GraphEdge):
    edge_type: str = EDGE_LOCATED_ON


class ReportedOnEdge(GraphEdge):
    edge_type: str = EDGE_REPORTED_ON


class NearFacilityEdge(GraphEdge):
    edge_type: str = EDGE_NEAR_FACILITY
    distance_m: int = Field(..., ge=0)


class TrafficObservedOnEdge(GraphEdge):
    edge_type: str = EDGE_TRAFFIC_OBSERVED_ON
    hour: int = Field(..., ge=0, le=23)


class AdjacentToEdge(GraphEdge):
    edge_type: str = EDGE_ADJACENT_TO
    connection_type: str
    distance_m: int = Field(..., ge=0)


class OverlapsWithEdge(GraphEdge):
    edge_type: str = EDGE_OVERLAPS_WITH
    shared_road_id: str
