"""Road geometry data access."""

from app.models.geo import RoadGeometry
from app.repositories.csv_base import KeyedCsvReadOnlyRepository


class RoadGeometryRepository(KeyedCsvReadOnlyRepository[RoadGeometry]):
    """Repository for road geometry sidecar datasets."""

    def __init__(self) -> None:
        super().__init__(
            filename="road_geometry.csv",
            model=RoadGeometry,
            id_field="road_id",
        )
