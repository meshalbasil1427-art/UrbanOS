"""Facility data access."""

from app.models.facility import Facility
from app.repositories.csv_base import KeyedRoadLinkedCsvReadOnlyRepository


class FacilityRepository(KeyedRoadLinkedCsvReadOnlyRepository[Facility]):
    """Repository for critical facility datasets."""

    def __init__(self) -> None:
        super().__init__(filename="facilities.csv", model=Facility, id_field="facility_id")
