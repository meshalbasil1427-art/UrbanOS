"""Traffic data access."""

from app.models.traffic import TrafficRecord
from app.repositories.csv_base import RoadLinkedCsvReadOnlyRepository


class TrafficRepository(RoadLinkedCsvReadOnlyRepository[TrafficRecord]):
    """Repository for traffic observation datasets."""

    def __init__(self) -> None:
        super().__init__(filename="traffic.csv", model=TrafficRecord)
