"""Project application service."""

from app.models.project import Project
from app.repositories.protocols import ReadOnlyRepositoryProtocol


class ProjectService:
    """Orchestrates read access to project datasets."""

    def __init__(self, repository: ReadOnlyRepositoryProtocol[Project]) -> None:
        self._repository = repository

    async def list_all(self) -> list[Project]:
        """Return all project records."""
        return await self._repository.get_all()
