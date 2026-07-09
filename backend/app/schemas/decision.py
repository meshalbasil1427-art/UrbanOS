"""Municipal Decision Support Layer API response schemas."""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class DecisionFlag(BaseModel):
    flag_type: str
    triggered: bool
    explanation: str
    source_index: str | None = None
    source_value: float | None = None
    threshold_used: float | None = None
    supporting_evidence: dict[str, Any] = Field(default_factory=dict)


class ProjectDecisionInsight(BaseModel):
    project_id: str
    flags: list[DecisionFlag]
    primary_flag: str
    uii_score: int
    uii_band: str
    affected_roads_summary: list[str]
    explanation_notes: list[str] = Field(default_factory=list)
    calculated_at: datetime


class RoadDecisionInsight(BaseModel):
    road_id: str
    flags: list[DecisionFlag]
    primary_flag: str
    uri_score: int
    uri_band: str
    connected_project_count: int
    explanation_notes: list[str] = Field(default_factory=list)
    calculated_at: datetime


class CoordinationDecisionInsight(BaseModel):
    project_id_a: str
    project_id_b: str
    flags: list[DecisionFlag]
    primary_flag: str
    uoi_score: int
    uoi_band: str
    explanation_notes: list[str] = Field(default_factory=list)
    calculated_at: datetime


class DecisionOverviewResponse(BaseModel):
    project_insights: list[ProjectDecisionInsight]
    road_insights: list[RoadDecisionInsight]
    coordination_insights: list[CoordinationDecisionInsight]
    flag_counts: dict[str, int]
    calculated_at: datetime
