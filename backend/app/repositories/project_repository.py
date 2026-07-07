"""Project data access."""

from app.models.project import Project
from app.repositories.csv_base import KeyedRoadLinkedCsvReadOnlyRepository


class ProjectRepository(KeyedRoadLinkedCsvReadOnlyRepository[Project]):
    """Repository for infrastructure project datasets."""

    def __init__(self) -> None:
        super().__init__(filename="projects.csv", model=Project, id_field="project_id")
