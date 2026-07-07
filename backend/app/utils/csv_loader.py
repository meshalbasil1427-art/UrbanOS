"""Shared CSV loading utilities for the data layer."""

from __future__ import annotations

import csv
import logging
from pathlib import Path
from typing import TypeVar

from pydantic import BaseModel

from app.core.config import settings

logger = logging.getLogger(__name__)

T = TypeVar("T", bound=BaseModel)


def get_data_file_path(filename: str) -> Path:
    """Resolve the absolute path to a dataset CSV file."""
    return settings.DATA_DIR / filename


def load_csv_records(filename: str, model: type[T]) -> list[T]:
    """Load and parse a CSV file into a list of Pydantic models."""
    file_path = get_data_file_path(filename)

    if not file_path.exists():
        logger.error("Dataset file not found: %s", file_path)
        raise FileNotFoundError(f"Dataset file not found: {file_path}")

    records: list[T] = []

    with file_path.open(encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            records.append(model.model_validate(row))

    logger.info("Loaded %d records from %s", len(records), filename)
    return records
