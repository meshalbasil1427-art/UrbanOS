"""Runtime dataset referential-integrity validation."""

from __future__ import annotations

import logging
from typing import Callable

from pydantic import BaseModel

from app.core.exceptions import DataIntegrityError
from app.models.complaint import Complaint
from app.models.facility import Facility
from app.models.geo import (
    DistrictGeometry,
    FacilityLocation,
    ProjectLocation,
    RoadGeometry,
)
from app.models.project import Project
from app.models.road import Road
from app.models.road_adjacency import RoadAdjacency
from app.models.traffic import TrafficRecord
from app.services.municipal_truth_validators import is_unresolved_district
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
        self._validate_geo_datasets(roads, road_ids)

        logger.info("Data integrity validation passed for all datasets")

    def _validate_geo_datasets(self, roads: list[Road], valid_road_ids: set[str]) -> None:
        """Validate geospatial sidecar datasets and one-to-one coverage."""
        projects = load_csv_records("projects.csv", Project)
        facilities = load_csv_records("facilities.csv", Facility)
        project_by_id = {project.project_id: project for project in projects}
        facility_by_id = {facility.facility_id: facility for facility in facilities}
        # Roads with an unresolved district (HD-01/HD-02: geometry could not
        # verify a real district) declare no district geometry rather than
        # a fabricated placeholder, so they are excluded from the coverage
        # requirement below.
        district_names = {
            road.district
            for road in roads
            if road.district and not is_unresolved_district(road.district)
        }

        road_geometries = load_csv_records("road_geometry.csv", RoadGeometry)
        project_locations = load_csv_records("project_locations.csv", ProjectLocation)
        facility_locations = load_csv_records("facility_locations.csv", FacilityLocation)
        district_geometries = load_csv_records("district_geometries.csv", DistrictGeometry)

        self._validate_unique_geo_keys(
            dataset_name="road_geometry.csv",
            records=road_geometries,
            key_getter=lambda record: record.road_id,
            expected_ids=valid_road_ids,
            entity_label="road",
        )
        self._validate_unique_geo_keys(
            dataset_name="project_locations.csv",
            records=project_locations,
            key_getter=lambda record: record.project_id,
            expected_ids=set(project_by_id),
            entity_label="project",
        )
        self._validate_unique_geo_keys(
            dataset_name="facility_locations.csv",
            records=facility_locations,
            key_getter=lambda record: record.facility_id,
            expected_ids=set(facility_by_id),
            entity_label="facility",
        )
        # Districts are reference/administrative entities: a district
        # polygon may legitimately exist without any road currently
        # claiming it (e.g. a road with an unresolved district, HD-01/HD-02).
        # Unlike the road/project/facility sidecars, coverage only requires
        # no *missing* geometry for a referenced district, not an exact
        # 1:1 set match and not a duplicate check waived — duplicates are
        # still checked.
        district_geometry_names = [record.district_name for record in district_geometries]
        duplicate_districts = sorted(
            name for name in set(district_geometry_names) if district_geometry_names.count(name) > 1
        )
        if duplicate_districts:
            raise DataIntegrityError(
                dataset_name="district_geometries.csv",
                record_id="district_geometries.csv",
                invalid_road_id="",
                message=f"district_geometries.csv duplicate district ids: {duplicate_districts}.",
            )
        missing_districts = district_names - set(district_geometry_names)
        if missing_districts:
            raise DataIntegrityError(
                dataset_name="district_geometries.csv",
                record_id="district_geometries.csv",
                invalid_road_id="",
                message=(
                    "district_geometries.csv coverage mismatch: missing district "
                    f"ids: {sorted(missing_districts)}."
                ),
            )

        for record in road_geometries:
            if record.road_id not in valid_road_ids:
                raise DataIntegrityError(
                    dataset_name="road_geometry.csv",
                    record_id=record.road_id,
                    invalid_road_id=record.road_id,
                    message=(
                        f"road_geometry.csv record '{record.road_id}' references unknown road_id."
                    ),
                )

        for record in project_locations:
            project = project_by_id.get(record.project_id)
            if project is None:
                raise DataIntegrityError(
                    dataset_name="project_locations.csv",
                    record_id=record.project_id,
                    invalid_road_id=record.road_id,
                    message=(
                        f"project_locations.csv record '{record.project_id}' references "
                        "unknown project_id."
                    ),
                )
            if record.road_id != project.road_id:
                raise DataIntegrityError(
                    dataset_name="project_locations.csv",
                    record_id=record.project_id,
                    invalid_road_id=record.road_id,
                    message=(
                        f"project_locations.csv record '{record.project_id}' road_id "
                        f"'{record.road_id}' does not match projects.csv road_id "
                        f"'{project.road_id}'."
                    ),
                )

        for record in facility_locations:
            facility = facility_by_id.get(record.facility_id)
            if facility is None:
                raise DataIntegrityError(
                    dataset_name="facility_locations.csv",
                    record_id=record.facility_id,
                    invalid_road_id=record.road_id,
                    message=(
                        f"facility_locations.csv record '{record.facility_id}' references "
                        "unknown facility_id."
                    ),
                )
            if record.road_id != facility.road_id:
                raise DataIntegrityError(
                    dataset_name="facility_locations.csv",
                    record_id=record.facility_id,
                    invalid_road_id=record.road_id,
                    message=(
                        f"facility_locations.csv record '{record.facility_id}' road_id "
                        f"'{record.road_id}' does not match facilities.csv road_id "
                        f"'{facility.road_id}'."
                    ),
                )

    @staticmethod
    def _validate_unique_geo_keys(
        dataset_name: str,
        records: list[BaseModel],
        key_getter: Callable[[BaseModel], str],
        expected_ids: set[str],
        entity_label: str,
    ) -> None:
        """Ensure one geo sidecar row per expected ID with no duplicate keys."""
        keys = [key_getter(record) for record in records]
        actual_ids = set(keys)

        if len(keys) != len(expected_ids):
            raise DataIntegrityError(
                dataset_name=dataset_name,
                record_id=dataset_name,
                invalid_road_id="",
                message=(
                    f"{dataset_name} row count mismatch: expected {len(expected_ids)} "
                    f"{entity_label} rows, found {len(keys)}."
                ),
            )

        if len(keys) != len(actual_ids):
            duplicate_ids = sorted(
                key for key in actual_ids if keys.count(key) > 1
            )
            raise DataIntegrityError(
                dataset_name=dataset_name,
                record_id=dataset_name,
                invalid_road_id="",
                message=(
                    f"{dataset_name} duplicate {entity_label} ids: {duplicate_ids}."
                ),
            )

        missing = expected_ids - actual_ids
        extra = actual_ids - expected_ids
        if missing or extra:
            detail_parts = []
            if missing:
                detail_parts.append(f"missing {entity_label} ids: {sorted(missing)}")
            if extra:
                detail_parts.append(f"unexpected {entity_label} ids: {sorted(extra)}")
            raise DataIntegrityError(
                dataset_name=dataset_name,
                record_id=dataset_name,
                invalid_road_id="",
                message=f"{dataset_name} coverage mismatch: {'; '.join(detail_parts)}.",
            )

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
