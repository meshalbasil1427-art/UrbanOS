"""Shared API helpers."""

import logging
from collections.abc import Awaitable
from typing import TypeVar

from fastapi import HTTPException, status
from pydantic import BaseModel

from app.core.exceptions import DataSourceNotFoundError

logger = logging.getLogger(__name__)

TModel = TypeVar("TModel", bound=BaseModel)
TResponse = TypeVar("TResponse", bound=BaseModel)


async def fetch_all_as_dtos(
    list_coro: Awaitable[list[TModel]],
    response_model: type[TResponse],
) -> list[TResponse]:
    """Execute a service list operation and map internal models to response DTOs."""
    try:
        records = await list_coro
    except DataSourceNotFoundError as exc:
        logger.exception("Data source unavailable")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Data source is currently unavailable.",
        ) from exc

    return [response_model.model_validate(record, from_attributes=True) for record in records]
