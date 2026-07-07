"""Road application service."""

from app.models.road import Road
from app.repositories.protocols import ReadOnlyRepositoryProtocol


class RoadService:
    """Orchestrates read access to road datasets."""

    def __init__(self, repository: ReadOnlyRepositoryProtocol[Road]) -> None:
        self._repository = repository

    async def list_all(self) -> list[Road]:
        """Return all road records."""
        return await self._repository.get_all()
