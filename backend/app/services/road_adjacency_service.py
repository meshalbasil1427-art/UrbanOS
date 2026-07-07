"""Road adjacency application service."""

from app.models.road_adjacency import RoadAdjacency
from app.repositories.protocols import ReadOnlyRepositoryProtocol


class RoadAdjacencyService:
    """Orchestrates read access to road adjacency datasets."""

    def __init__(self, repository: ReadOnlyRepositoryProtocol[RoadAdjacency]) -> None:
        self._repository = repository

    async def list_all(self) -> list[RoadAdjacency]:
        """Return all road adjacency records."""
        return await self._repository.get_all()
