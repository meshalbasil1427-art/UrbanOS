"""District geometry data access."""

from app.models.geo import DistrictGeometry
from app.repositories.csv_base import KeyedCsvReadOnlyRepository


class DistrictGeometryRepository(KeyedCsvReadOnlyRepository[DistrictGeometry]):
    """Repository for district centroid sidecar datasets."""

    def __init__(self) -> None:
        super().__init__(
            filename="district_geometries.csv",
            model=DistrictGeometry,
            id_field="district_name",
        )
