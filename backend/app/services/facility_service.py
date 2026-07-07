"""Facility application service."""

from app.models.facility import Facility
from app.repositories.protocols import ReadOnlyRepositoryProtocol


class FacilityService:
    """Orchestrates read access to facility datasets."""

    def __init__(self, repository: ReadOnlyRepositoryProtocol[Facility]) -> None:
        self._repository = repository

    async def list_all(self) -> list[Facility]:
        """Return all facility records."""
        return await self._repository.get_all()
