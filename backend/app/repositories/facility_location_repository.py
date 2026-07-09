"""Facility location data access."""

from app.models.geo import FacilityLocation
from app.repositories.csv_base import KeyedCsvReadOnlyRepository


class FacilityLocationRepository(KeyedCsvReadOnlyRepository[FacilityLocation]):
    """Repository for facility location sidecar datasets."""

    def __init__(self) -> None:
        super().__init__(
            filename="facility_locations.csv",
            model=FacilityLocation,
            id_field="facility_id",
        )
