"""Model context / prototype metadata API."""

from fastapi import APIRouter

from app.core.config import settings
from app.schemas.meta import ModelContextResponse

router = APIRouter(tags=["meta"])


@router.get("/meta/model-context", response_model=ModelContextResponse)
async def get_model_context() -> ModelContextResponse:
    """Return the prototype model reference date used for all scoring."""
    return ModelContextResponse(
        reference_date=settings.model_reference_date,
        context_type="prototype_model",
        is_live=False,
    )
