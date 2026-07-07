from abc import ABC, abstractmethod
from typing import Generic, TypeVar

T = TypeVar("T")
ID = TypeVar("ID")


class ReadOnlyRepository(ABC, Generic[T]):
    """Abstract read-only repository."""

    @abstractmethod
    async def get_all(self) -> list[T]:
        raise NotImplementedError


class KeyedReadOnlyRepository(ReadOnlyRepository[T], Generic[T]):
    """Abstract read-only repository for entities with a unique identifier."""

    @abstractmethod
    async def get_by_id(self, entity_id: str) -> T | None:
        raise NotImplementedError


class RoadLinkedReadOnlyRepository(ReadOnlyRepository[T], Generic[T]):
    """Abstract read-only repository for entities linked to a road."""

    @abstractmethod
    async def get_by_road_id(self, road_id: str) -> list[T]:
        raise NotImplementedError


class BaseRepository(ABC, Generic[T, ID]):
    """Abstract base repository for full CRUD operations."""

    @abstractmethod
    async def get_by_id(self, entity_id: ID) -> T | None:
        raise NotImplementedError

    @abstractmethod
    async def get_all(self) -> list[T]:
        raise NotImplementedError

    @abstractmethod
    async def create(self, entity: T) -> T:
        raise NotImplementedError

    @abstractmethod
    async def update(self, entity_id: ID, entity: T) -> T | None:
        raise NotImplementedError

    @abstractmethod
    async def delete(self, entity_id: ID) -> bool:
        raise NotImplementedError
