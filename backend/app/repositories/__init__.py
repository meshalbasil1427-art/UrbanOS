"""Repository layer — data access abstractions."""

from app.repositories.base import (
    BaseRepository,
    KeyedReadOnlyRepository,
    ReadOnlyRepository,
    RoadLinkedReadOnlyRepository,
)
from app.repositories.complaint_repository import ComplaintRepository
from app.repositories.csv_base import (
    CsvReadOnlyRepository,
    KeyedCsvReadOnlyRepository,
    KeyedRoadLinkedCsvReadOnlyRepository,
    RoadLinkedCsvReadOnlyRepository,
)
from app.repositories.facility_repository import FacilityRepository
from app.repositories.project_repository import ProjectRepository
from app.repositories.protocols import (
    KeyedReadOnlyRepositoryProtocol,
    ReadOnlyRepositoryProtocol,
    RoadLinkedReadOnlyRepositoryProtocol,
)
from app.repositories.road_repository import RoadRepository
from app.repositories.traffic_repository import TrafficRepository

__all__ = [
    "BaseRepository",
    "ComplaintRepository",
    "CsvReadOnlyRepository",
    "FacilityRepository",
    "KeyedCsvReadOnlyRepository",
    "KeyedReadOnlyRepository",
    "KeyedReadOnlyRepositoryProtocol",
    "KeyedRoadLinkedCsvReadOnlyRepository",
    "ProjectRepository",
    "ReadOnlyRepository",
    "ReadOnlyRepositoryProtocol",
    "RoadLinkedCsvReadOnlyRepository",
    "RoadLinkedReadOnlyRepository",
    "RoadLinkedReadOnlyRepositoryProtocol",
    "RoadRepository",
    "TrafficRepository",
]
