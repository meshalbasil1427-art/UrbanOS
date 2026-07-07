"""Data layer API endpoint tests."""

import pytest

from app.core.config import settings
from app.utils.csv_loader import load_csv_records
from app.models.road import Road
from app.models.project import Project
from app.models.complaint import Complaint
from app.models.facility import Facility
from app.models.traffic import TrafficRecord


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("path", "expected_min_count"),
    [
        ("/api/roads", 12),
        ("/api/projects", 30),
        ("/api/complaints", 80),
        ("/api/facilities", 20),
        ("/api/traffic", 48),
    ],
)
async def test_data_endpoints_return_json(client, path, expected_min_count):
    response = await client.get(path)
    assert response.status_code == 200
    payload = response.json()
    assert isinstance(payload, list)
    assert len(payload) == expected_min_count


@pytest.mark.asyncio
async def test_roads_response_shape(client):
    response = await client.get("/api/roads")
    road = response.json()[0]
    assert set(road.keys()) == {
        "road_id",
        "road_name",
        "district",
        "length_km",
        "lanes",
        "surface_age_years",
        "last_maintenance",
        "road_type",
    }


def test_dataset_foreign_keys_reference_valid_roads():
    roads = load_csv_records("roads.csv", Road)
    road_ids = {road.road_id for road in roads}

    projects = load_csv_records("projects.csv", Project)
    complaints = load_csv_records("complaints.csv", Complaint)
    facilities = load_csv_records("facilities.csv", Facility)
    traffic = load_csv_records("traffic.csv", TrafficRecord)

    assert len(roads) == 12
    assert len(projects) == 30
    assert len(complaints) == 80
    assert len(facilities) == 20
    assert len(traffic) > 0

    for project in projects:
        assert project.road_id in road_ids

    for complaint in complaints:
        assert complaint.road_id in road_ids

    for facility in facilities:
        assert facility.road_id in road_ids

    for record in traffic:
        assert record.road_id in road_ids


def test_projects_include_required_agencies():
    projects = load_csv_records("projects.csv", Project)
    agencies = {project.agency for project in projects}
    assert agencies >= {"Municipality", "Water", "Electricity", "Telecom", "Sewage"}


def test_overlapping_projects_on_same_road():
    projects = load_csv_records("projects.csv", Project)
    road_project_counts: dict[str, int] = {}
    for project in projects:
        road_project_counts[project.road_id] = road_project_counts.get(project.road_id, 0) + 1
    assert any(count > 1 for count in road_project_counts.values())


def test_data_dir_configured():
    assert settings.DATA_DIR.exists()
