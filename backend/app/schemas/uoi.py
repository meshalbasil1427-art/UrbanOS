"""UOI API response schemas."""

from datetime import datetime

from pydantic import BaseModel, Field


class UOISubScoreBreakdown(BaseModel):
    spatial_proximity_score: float
    temporal_proximity_score: float
    shared_district_score: float
    combined_disruption_score: float
    fragility_overlap_score: float
    shared_facility_exposure_score: float
    project_type_compatibility_score: float


class UOIWeightedContribution(BaseModel):
    component: str
    weight: int
    sub_score: float
    weighted_points: float


class UOIPairResult(BaseModel):
    project_id_a: str
    project_id_b: str
    final_score: int
    band: str
    breakdown: UOISubScoreBreakdown
    weighted_contributions: list[UOIWeightedContribution]
    calculated_at: datetime
    explanation_notes: list[str] = Field(default_factory=list)


class UOICandidatesResponse(BaseModel):
    project_id: str
    candidates: list[UOIPairResult]
    count: int
    calculated_at: datetime


class UOIAllResponse(BaseModel):
    results: list[UOIPairResult]
    pairs_evaluated: int
    pairs_gated_out: int
    calculated_at: datetime
