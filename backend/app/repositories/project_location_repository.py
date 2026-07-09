"""Project location data access."""

from app.models.geo import ProjectLocation
from app.repositories.csv_base import KeyedCsvReadOnlyRepository


class ProjectLocationRepository(KeyedCsvReadOnlyRepository[ProjectLocation]):
    """Repository for project location sidecar datasets."""

    def __init__(self) -> None:
        super().__init__(
            filename="project_locations.csv",
            model=ProjectLocation,
            id_field="project_id",
        )
