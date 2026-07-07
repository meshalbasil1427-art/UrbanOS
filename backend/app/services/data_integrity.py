"""Runtime dataset referential-integrity validation."""

from __future__ import annotations

import logging
from typing import Callable

from pydantic import BaseModel

from app.core.exceptions import DataIntegrityError
from app.models.complaint import Complaint
from app.models.facility import Facility
from app.models.project import Project
from app.models.road import Road
from app.models.road_adjacency import RoadAdjacency
from app.models.traffic import TrafficRecord
from app.utils.csv_loader import load_csv_records

logger = logging.getLogger(__name__)


class DataIntegrityService:
    """Validates referential integrity across Phase 2 CSV datasets."""

    def validate_all(self) -> None:
        """Validate all dataset relationships. Raises DataIntegrityError on failure."""
        roads = load_csv_records("roads.csv", Road)
        road_ids = {road.road_id for road in roads}

        self._validate_road_foreign_keys(
            dataset_name="projects.csv",
            records=load_csv_records("projects.csv", Project),
            record_id_getter=lambda record: record.project_id,
            road_id_getter=lambda record: record.road_id,
            valid_road_ids=road_ids,
        )
        self._validate_road_foreign_keys(
            dataset_name="complaints.csv",
            records=load_csv_records("complaints.csv", Complaint),
            record_id_getter=lambda record: record.complaint_id,
            road_id_getter=lambda record: record.road_id,
            valid_road_ids=road_ids,
        )
        self._validate_road_foreign_keys(
            dataset_name="facilities.csv",
            records=load_csv_records("facilities.csv", Facility),
            record_id_getter=lambda record: record.facility_id,
            road_id_getter=lambda record: record.road_id,
            valid_road_ids=road_ids,
        )
        self._validate_road_foreign_keys(
            dataset_name="traffic.csv",
            records=load_csv_records("traffic.csv", TrafficRecord),
            record_id_getter=lambda record: f"{record.road_id}:{record.hour}",
            road_id_getter=lambda record: record.road_id,
            valid_road_ids=road_ids,
        )
        self._validate_road_adjacency(
            records=load_csv_records("road_adjacency.csv", RoadAdjacency),
            valid_road_ids=road_ids,
        )

        logger.info("Data integrity validation passed for all datasets")

    def _validate_road_adjacency(
        self,
        records: list[RoadAdjacency],
        valid_road_ids: set[str],
    ) -> None:
        """Ensure adjacency records reference valid roads and contain no self-loops."""
        for record in records:
            record_id = f"{record.source_road_id}->{record.target_road_id}"
            if record.source_road_id == record.target_road_id:
                logger.error(
                    "Data integrity violation | dataset=road_adjacency.csv | record_id=%s | "
                    "invalid_road_id=%s",
                    record_id,
                    record.source_road_id,
                )
                raise DataIntegrityError(
                    dataset_name="road_adjacency.csv",
                    record_id=record_id,
                    invalid_road_id=record.source_road_id,
                    message=(
                        f"Adjacency self-loop is not allowed for road '{record.source_road_id}'."
                    ),
                )
            if record.source_road_id not in valid_road_ids:
                logger.error(
                    "Data integrity violation | dataset=road_adjacency.csv | record_id=%s | "
                    "invalid_road_id=%s",
                    record_id,
                    record.source_road_id,
                )
                raise DataIntegrityError(
                    dataset_name="road_adjacency.csv",
                    record_id=record_id,
                    invalid_road_id=record.source_road_id,
                )
            if record.target_road_id not in valid_road_ids:
                logger.error(
                    "Data integrity violation | dataset=road_adjacency.csv | record_id=%s | "
                    "invalid_road_id=%s",
                    record_id,
                    record.target_road_id,
                )
                raise DataIntegrityError(
                    dataset_name="road_adjacency.csv",
                    record_id=record_id,
                    invalid_road_id=record.target_road_id,
                )

    def _validate_road_foreign_keys(
        self,
        dataset_name: str,
        records: list[BaseModel],
        record_id_getter: Callable[[BaseModel], str],
        road_id_getter: Callable[[BaseModel], str],
        valid_road_ids: set[str],
    ) -> None:
        """Ensure every record references an existing road_id."""
        for record in records:
            record_id = record_id_getter(record)
            road_id = road_id_getter(record)
            if road_id not in valid_road_ids:
                logger.error(
                    "Data integrity violation | dataset=%s | record_id=%s | invalid_road_id=%s",
                    dataset_name,
                    record_id,
                    road_id,
                )
                raise DataIntegrityError(
                    dataset_name=dataset_name,
                    record_id=record_id,
                    invalid_road_id=road_id,
                )
