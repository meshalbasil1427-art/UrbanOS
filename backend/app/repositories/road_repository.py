"""Road data access."""

from app.models.road import Road
from app.repositories.csv_base import KeyedCsvReadOnlyRepository


class RoadRepository(KeyedCsvReadOnlyRepository[Road]):
    """Repository for road segment datasets."""

    def __init__(self) -> None:
        super().__init__(filename="roads.csv", model=Road, id_field="road_id")
