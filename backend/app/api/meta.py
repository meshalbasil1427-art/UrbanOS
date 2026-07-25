"""Model context / prototype metadata API."""

from fastapi import APIRouter, Depends

from app.core.config import settings
from app.core.dependencies import get_geo_service
from app.schemas.meta import DatasetCounts, ModelContextResponse
from app.services.geo_service import GeoService

router = APIRouter(tags=["meta"])


@router.get("/meta/model-context", response_model=ModelContextResponse)
async def get_model_context(
    service: GeoService = Depends(get_geo_service),
) -> ModelContextResponse:
    """Return the prototype model reference date, active data profile, and
    dataset counts computed from the repositories currently loaded."""
    counts = await service.get_dataset_counts()
    return ModelContextResponse(
        reference_date=settings.model_reference_date,
        context_type="prototype_model",
        is_live=False,
        data_profile=settings.RASED_DATA_PROFILE,  # type: ignore[arg-type]
        dataset_counts=DatasetCounts(**counts),
    )
