"""Runtime data integrity validation tests."""

import pytest

from app.core.exceptions import DataIntegrityError
from app.models.project import Project
from app.models.road import Road
from app.services.data_integrity import DataIntegrityService
from app.utils.csv_loader import load_csv_records


def test_data_integrity_service_passes_for_valid_datasets():
    DataIntegrityService().validate_all()


def test_projects_planned_end_not_before_planned_start():
    projects = load_csv_records("projects.csv", Project)
    invalid = [
        (project.project_id, project.planned_start, project.planned_end)
        for project in projects
        if project.planned_end < project.planned_start
    ]
    assert not invalid, f"projects.csv has invalid date order: {invalid}"


def test_data_integrity_service_rejects_invalid_road_reference(monkeypatch):
    service = DataIntegrityService()

    roads = [Road(
        road_id="R001",
        road_name="Test Road",
        district="Al Narjis",
        length_km=1.0,
        lanes=2,
        surface_age_years=1,
        last_maintenance="2025-01-01",
        road_type="local",
    )]
    projects = [Project(
        project_id="P999",
        road_id="R404",
        agency="Municipality",
        project_type="road_resurfacing",
        planned_start="2025-01-01",
        planned_end="2025-02-01",
        priority="high",
        status="planned",
        estimated_cost=1000,
    )]

    def fake_load(filename: str, model: type):
        if filename == "roads.csv":
            return roads
        if filename == "projects.csv":
            return projects
        if filename == "complaints.csv":
            return []
        if filename == "facilities.csv":
            return []
        if filename == "traffic.csv":
            return []
        raise FileNotFoundError(filename)

    monkeypatch.setattr("app.services.data_integrity.load_csv_records", fake_load)

    with pytest.raises(DataIntegrityError) as exc_info:
        service.validate_all()

    error = exc_info.value
    assert error.dataset_name == "projects.csv"
    assert error.record_id == "P999"
    assert error.invalid_road_id == "R404"
