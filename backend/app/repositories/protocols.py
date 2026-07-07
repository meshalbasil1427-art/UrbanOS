"""Repository abstractions for dependency inversion."""

from __future__ import annotations

from typing import Protocol, TypeVar

from pydantic import BaseModel

T = TypeVar("T", bound=BaseModel)


class ReadOnlyRepositoryProtocol(Protocol[T]):
    """Read-only repository contract for listing entities."""

    async def get_all(self) -> list[T]:
        """Return all records."""
        ...


class KeyedReadOnlyRepositoryProtocol(ReadOnlyRepositoryProtocol[T], Protocol[T]):
    """Read-only repository contract for entities with a unique identifier."""

    async def get_by_id(self, entity_id: str) -> T | None:
        """Return a single record by identifier."""
        ...


class RoadLinkedReadOnlyRepositoryProtocol(ReadOnlyRepositoryProtocol[T], Protocol[T]):
    """Read-only repository contract for entities linked to a road."""

    async def get_by_road_id(self, road_id: str) -> list[T]:
        """Return all records associated with a road."""
        ...
