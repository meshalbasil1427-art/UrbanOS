"""Traffic application service."""

from app.models.traffic import TrafficRecord
from app.repositories.protocols import ReadOnlyRepositoryProtocol


class TrafficService:
    """Orchestrates read access to traffic datasets."""

    def __init__(self, repository: ReadOnlyRepositoryProtocol[TrafficRecord]) -> None:
        self._repository = repository

    async def list_all(self) -> list[TrafficRecord]:
        """Return all traffic records."""
        return await self._repository.get_all()
