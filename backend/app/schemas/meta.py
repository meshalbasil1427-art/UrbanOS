"""Prototype model metadata schemas."""

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


class ModelContextResponse(BaseModel):
    reference_date: date
    context_type: Literal["prototype_model"] = "prototype_model"
    is_live: bool = Field(default=False)
