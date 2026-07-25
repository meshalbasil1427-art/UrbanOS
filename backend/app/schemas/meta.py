"""Prototype model metadata schemas."""

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


class DatasetCounts(BaseModel):
    roads: int
    projects: int
    facilities: int
    districts: int


class ModelContextResponse(BaseModel):
    reference_date: date
    context_type: Literal["prototype_model"] = "prototype_model"
    is_live: bool = Field(default=False)
    data_profile: Literal["baseline", "extended_demo"]
    dataset_counts: DatasetCounts
