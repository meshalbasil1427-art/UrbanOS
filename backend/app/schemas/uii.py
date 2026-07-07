"""UII API response schemas."""

from datetime import datetime

from pydantic import BaseModel, Field


class UIISubScoreBreakdown(BaseModel):
    road_criticality_score: float
    direct_traffic_pressure_score: float
    adjacent_traffic_pressure_score: float
    facility_exposure_score: float
    duration_severity_score: float
    project_type_severity_score: float
    complaint_sensitivity_score: float
    district_concentration_score: float


class UIIWeightedContribution(BaseModel):
    component: str
    weight: int
    sub_score: float
    weighted_points: float


class UIIResult(BaseModel):
    project_id: str
    project_node_id: str
    affected_road_ids: list[str]
    final_score: int
    band: str
    breakdown: UIISubScoreBreakdown
    weighted_contributions: list[UIIWeightedContribution]
    calculated_at: datetime
    explanation_notes: list[str] = Field(default_factory=list)


class UIIAllResponse(BaseModel):
    results: list[UIIResult]
    count: int
    calculated_at: datetime
