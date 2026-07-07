"""Road adjacency data access."""

from app.models.road_adjacency import RoadAdjacency
from app.repositories.csv_base import CsvReadOnlyRepository


class RoadAdjacencyRepository(CsvReadOnlyRepository[RoadAdjacency]):
    """Repository for road adjacency datasets."""

    def __init__(self) -> None:
        super().__init__(filename="road_adjacency.csv", model=RoadAdjacency)
