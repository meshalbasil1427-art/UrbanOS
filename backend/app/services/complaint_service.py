"""Complaint application service."""

from app.models.complaint import Complaint
from app.repositories.protocols import ReadOnlyRepositoryProtocol


class ComplaintService:
    """Orchestrates read access to complaint datasets."""

    def __init__(self, repository: ReadOnlyRepositoryProtocol[Complaint]) -> None:
        self._repository = repository

    async def list_all(self) -> list[Complaint]:
        """Return all complaint records."""
        return await self._repository.get_all()
