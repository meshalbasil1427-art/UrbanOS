"""URI API response schemas."""

from datetime import datetime

from pydantic import BaseModel, Field


class URISubScoreBreakdown(BaseModel):
    age_score: float
    maintenance_score: float
    complaint_score: float
    traffic_stress_score: float
    project_activity_score: float
    facility_criticality_score: float
    road_importance_score: float


class URIWeightedContribution(BaseModel):
    component: str
    weight: int
    sub_score: float
    weighted_points: float


class URIResult(BaseModel):
    road_id: str
    road_node_id: str
    final_score: int
    band: str
    breakdown: URISubScoreBreakdown
    weighted_contributions: list[URIWeightedContribution]
    calculated_at: datetime
    explanation_notes: list[str] = Field(default_factory=list)


class URIAllResponse(BaseModel):
    results: list[URIResult]
    count: int
    calculated_at: datetime
