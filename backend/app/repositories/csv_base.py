"""CSV-backed read-only repository implementations."""

from __future__ import annotations

import logging
from abc import ABC
from typing import ClassVar, Generic, TypeVar

from pydantic import BaseModel

from app.core.exceptions import DataLayerReadOnlyError, DataSourceNotFoundError
from app.repositories.base import KeyedReadOnlyRepository, ReadOnlyRepository, RoadLinkedReadOnlyRepository
from app.utils.csv_loader import load_csv_records

logger = logging.getLogger(__name__)

T = TypeVar("T", bound=BaseModel)


class CsvReadOnlyRepository(ReadOnlyRepository[T], ABC, Generic[T]):
    """Base repository that loads a CSV file once and caches records in memory."""

    _cache: ClassVar[dict[str, list[BaseModel]]] = {}

    def __init__(self, filename: str, model: type[T]) -> None:
        self._filename = filename
        self._model = model
        self._cache_key = f"{type(self).__name__}:{filename}"

    def _ensure_loaded(self) -> list[T]:
        """Load dataset from disk on first access and reuse the in-memory cache."""
        if self._cache_key in self._cache:
            return self._cache[self._cache_key]  # type: ignore[return-value]

        try:
            records = load_csv_records(self._filename, self._model)
        except FileNotFoundError as exc:
            logger.exception("Failed to load dataset %s", self._filename)
            raise DataSourceNotFoundError(str(exc)) from exc

        self._cache[self._cache_key] = records
        return records

    async def get_all(self) -> list[T]:
        """Return all records from the cached dataset."""
        return list(self._ensure_loaded())


class KeyedCsvReadOnlyRepository(CsvReadOnlyRepository[T], KeyedReadOnlyRepository[T], ABC, Generic[T]):
    """CSV repository for entities that expose a unique string identifier field."""

    def __init__(self, filename: str, model: type[T], id_field: str) -> None:
        super().__init__(filename, model)
        self._id_field = id_field

    async def get_by_id(self, entity_id: str) -> T | None:
        """Return a single record by its identifier field."""
        return next(
            (
                record
                for record in self._ensure_loaded()
                if getattr(record, self._id_field) == entity_id
            ),
            None,
        )


class RoadLinkedCsvReadOnlyRepository(
    CsvReadOnlyRepository[T], RoadLinkedReadOnlyRepository[T], ABC, Generic[T]
):
    """CSV repository for entities linked to a road via road_id."""

    async def get_by_road_id(self, road_id: str) -> list[T]:
        """Return all records associated with a given road."""
        return [
            record
            for record in self._ensure_loaded()
            if getattr(record, "road_id", None) == road_id
        ]


class KeyedRoadLinkedCsvReadOnlyRepository(KeyedCsvReadOnlyRepository[T], ABC, Generic[T]):
    """CSV repository for keyed entities that also reference a road."""

    async def get_by_road_id(self, road_id: str) -> list[T]:
        """Return all records associated with a given road."""
        return [
            record
            for record in self._ensure_loaded()
            if getattr(record, "road_id", None) == road_id
        ]


class WritableCsvRepositoryMixin:
    """Mixin providing read-only phase write-operation guards for future CSV backends."""

    async def create(self, entity: T) -> T:
        raise DataLayerReadOnlyError("Create operations are not supported in Phase 2.")

    async def update(self, entity_id: str, entity: T) -> T | None:
        raise DataLayerReadOnlyError("Update operations are not supported in Phase 2.")

    async def delete(self, entity_id: str) -> bool:
        raise DataLayerReadOnlyError("Delete operations are not supported in Phase 2.")
