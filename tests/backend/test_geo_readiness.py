"""Geospatial presentation readiness tests."""

import csv
import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from app.core.dependencies import get_geo_service
from app.graph import nodes as graph_nodes
from app.models.geo import (
    GeoAccuracyLevel,
    GeoSourceType,
    ProjectLocation,
    RIYADH_LAT_MAX,
    RIYADH_LAT_MIN,
    RIYADH_LNG_MAX,
    RIYADH_LNG_MIN,
    RoadGeometry,
)
from app.models.facility import Facility
from app.models.project import Project
from app.models.road import Road
from app.core.exceptions import DataIntegrityError
from app.services.data_integrity import DataIntegrityService
from app.utils.csv_loader import load_csv_records

DATA_DIR = Path(__file__).resolve().parents[2] / "backend" / "app" / "data"

GEO_CSV_FILES = [
    "road_geometry.csv",
    "project_locations.csv",
    "facility_locations.csv",
    "district_geometries.csv",
]

EXPECTED_DISTRICTS = [
    "Al Aqiq",
    "Al Ghadeer",
    "Al Malqa",
    "Al Narjis",
    "Al Rabie",
    "Al Sahafa",
    "Al Yasmin",
    "Hittin",
]


@pytest.fixture
def geo_service():
    return get_geo_service()


def _csv_rows(filename: str) -> list[dict[str, str]]:
    with (DATA_DIR / filename).open(encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


@pytest.mark.parametrize("filename", GEO_CSV_FILES)
def test_geo_csv_exists(filename):
    path = DATA_DIR / filename
    assert path.exists()
    rows = _csv_rows(filename)
    assert rows


def test_geo_csv_row_counts():
    # P1-RX (HD-01/HD-02): a road with an unresolved district (real name
    # stripped, geometry could not verify a real district) declares no
    # district geometry rather than a fabricated placeholder, so district
    # coverage is a subset check, not an exact 1:1 row count like the other
    # geo sidecars.
    roads = load_csv_records("roads.csv", Road)
    projects = load_csv_records("projects.csv", Project)
    facilities = load_csv_records("facilities.csv", Facility)
    resolved_districts = {
        road.district for road in roads if not road.district.startswith("Unresolved")
    }

    assert len(load_csv_records("road_geometry.csv", RoadGeometry)) == len(roads)
    assert len(load_csv_records("project_locations.csv", ProjectLocation)) == len(projects)
    assert len(_csv_rows("facility_locations.csv")) == len(facilities)
    district_geometry_names = {row["district_name"] for row in _csv_rows("district_geometries.csv")}
    assert resolved_districts <= district_geometry_names


def test_geo_fk_integrity():
    roads = {road.road_id for road in load_csv_records("roads.csv", Road)}
    projects = {project.project_id: project for project in load_csv_records("projects.csv", Project)}
    facilities = {
        facility.facility_id: facility
        for facility in load_csv_records("facilities.csv", Facility)
    }

    for row in _csv_rows("road_geometry.csv"):
        assert row["road_id"] in roads

    for row in _csv_rows("project_locations.csv"):
        project = projects[row["project_id"]]
        assert row["road_id"] == project.road_id

    for row in _csv_rows("facility_locations.csv"):
        facility = facilities[row["facility_id"]]
        assert row["road_id"] == facility.road_id

    # District geometries may include real districts no road currently
    # claims (e.g. a road with an unresolved district) — coverage only
    # requires every claimed district to have geometry, checked above via
    # test_geo_csv_row_counts' subset assertion.


def test_geo_startup_integrity_validation():
    DataIntegrityService().validate_all()


@pytest.mark.parametrize(
    ("filename", "key"),
    [
        ("road_geometry.csv", "road_id"),
        ("project_locations.csv", "project_id"),
        ("facility_locations.csv", "facility_id"),
        ("district_geometries.csv", "district_name"),
    ],
)
def test_geo_sidecar_keys_are_unique(filename, key):
    keys = [row[key] for row in _csv_rows(filename)]
    assert len(keys) == len(set(keys))


def test_startup_validation_rejects_duplicate_road_geometry_extra_row(monkeypatch):
    road_geometries = load_csv_records("road_geometry.csv", RoadGeometry)
    duplicated = [road_geometries[0], road_geometries[0], *road_geometries[1:]]

    original_load = load_csv_records

    def mock_load(filename: str, model):
        if filename == "road_geometry.csv":
            return duplicated
        return original_load(filename, model)

    monkeypatch.setattr("app.services.data_integrity.load_csv_records", mock_load)

    with pytest.raises(DataIntegrityError, match="row count mismatch"):
        DataIntegrityService().validate_all()


def test_validate_unique_geo_keys_rejects_duplicate_without_extra_row():
    class FakeRecord:
        def __init__(self, road_id: str) -> None:
            self.road_id = road_id

    expected_ids = {f"R{i:03d}" for i in range(1, 13)}
    records = [FakeRecord("R001"), FakeRecord("R001")] + [
        FakeRecord(f"R{i:03d}") for i in range(2, 12)
    ]

    with pytest.raises(DataIntegrityError, match="duplicate road ids"):
        DataIntegrityService._validate_unique_geo_keys(
            dataset_name="road_geometry.csv",
            records=records,
            key_getter=lambda record: record.road_id,
            expected_ids=expected_ids,
            entity_label="road",
        )


def test_source_type_enum_validation():
    assert GeoSourceType("prototype_mock") == GeoSourceType.prototype_mock
    with pytest.raises(ValueError):
        GeoSourceType("invalid_source")


def test_accuracy_level_enum_validation():
    assert GeoAccuracyLevel("approximate") == GeoAccuracyLevel.approximate
    with pytest.raises(ValueError):
        GeoAccuracyLevel("invalid_accuracy")


def test_invalid_enum_row_fails_model_validation():
    with pytest.raises(ValidationError):
        ProjectLocation.model_validate(
            {
                "project_id": "P001",
                "road_id": "R001",
                "lat": 24.81,
                "lng": 46.65,
                "source_type": "bad_source",
                "accuracy_level": "approximate",
                "geometry_source_note": "test",
            }
        )


def test_coordinate_bounds_and_lng_lat_order():
    for record in load_csv_records("road_geometry.csv", RoadGeometry):
        lines = (
            [record.coordinates]
            if record.geometry_type == "LineString"
            else record.coordinates
        )
        for line in lines:
            for lng, lat in line:
                assert RIYADH_LAT_MIN <= lat <= RIYADH_LAT_MAX
                assert RIYADH_LNG_MIN <= lng <= RIYADH_LNG_MAX
                assert lng > lat, "Road coordinates must be [lng, lat], not [lat, lng]."

    for row in _csv_rows("project_locations.csv"):
        lat = float(row["lat"])
        lng = float(row["lng"])
        assert RIYADH_LAT_MIN <= lat <= RIYADH_LAT_MAX
        assert RIYADH_LNG_MIN <= lng <= RIYADH_LNG_MAX
        assert lng > lat

    for row in _csv_rows("facility_locations.csv"):
        lat = float(row["lat"])
        lng = float(row["lng"])
        assert RIYADH_LAT_MIN <= lat <= RIYADH_LAT_MAX
        assert RIYADH_LNG_MIN <= lng <= RIYADH_LNG_MAX
        assert lng > lat

    for row in _csv_rows("district_geometries.csv"):
        lat = float(row["centroid_lat"])
        lng = float(row["centroid_lng"])
        assert RIYADH_LAT_MIN <= lat <= RIYADH_LAT_MAX
        assert RIYADH_LNG_MIN <= lng <= RIYADH_LNG_MAX
        assert lng > lat


def test_coordinates_json_parsed_with_json_loads():
    row = _csv_rows("road_geometry.csv")[0]
    parsed = json.loads(row["coordinates_json"])
    record = load_csv_records("road_geometry.csv", RoadGeometry)[0]
    assert isinstance(parsed, list)
    assert record.coordinates == parsed


@pytest.mark.asyncio
async def test_geo_api_endpoints(client):
    roads_response = await client.get("/api/geo/roads")
    assert roads_response.status_code == 200
    roads_payload = roads_response.json()
    assert len(roads_payload) == 12
    assert isinstance(roads_payload[0]["geometry"]["coordinates"], list)
    assert "coordinates_json" not in roads_payload[0]

    road_response = await client.get("/api/geo/road/R001")
    assert road_response.status_code == 200
    assert road_response.json()["road_id"] == "R001"

    projects_response = await client.get("/api/geo/projects")
    assert projects_response.status_code == 200
    assert len(projects_response.json()) == 30

    project_response = await client.get("/api/geo/project/P001")
    assert project_response.status_code == 200
    assert project_response.json()["project_id"] == "P001"

    facilities_response = await client.get("/api/geo/facilities")
    assert facilities_response.status_code == 200
    assert len(facilities_response.json()) == 20

    facility_response = await client.get("/api/geo/facility/F001")
    assert facility_response.status_code == 200
    assert facility_response.json()["facility_id"] == "F001"

    districts_response = await client.get("/api/geo/districts")
    assert districts_response.status_code == 200
    assert len(districts_response.json()) == 8

    district_response = await client.get("/api/geo/district/Al%20Narjis")
    assert district_response.status_code == 200
    assert district_response.json()["district_name"] == "Al Narjis"

    overview_response = await client.get("/api/geo/overview")
    assert overview_response.status_code == 200
    overview_payload = overview_response.json()
    assert overview_payload["counts"]["roads"] == 12
    assert overview_payload["counts"]["projects"] == 30
    assert overview_payload["counts"]["facilities"] == 20
    assert overview_payload["counts"]["districts"] == 8


@pytest.mark.asyncio
async def test_geo_unknown_ids_return_404(client):
    assert (await client.get("/api/geo/road/R404")).status_code == 404
    assert (await client.get("/api/geo/project/P404")).status_code == 404
    assert (await client.get("/api/geo/facility/F404")).status_code == 404
    assert (await client.get("/api/geo/district/Unknown%20District")).status_code == 404


@pytest.mark.asyncio
async def test_existing_api_shapes_unchanged(client):
    road = (await client.get("/api/roads")).json()[0]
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

    project = (await client.get("/api/projects")).json()[0]
    assert set(project.keys()) == {
        "project_id",
        "road_id",
        "agency",
        "project_type",
        "planned_start",
        "planned_end",
        "priority",
        "status",
        "estimated_cost",
    }

    facility = (await client.get("/api/facilities")).json()[0]
    assert set(facility.keys()) == {
        "facility_id",
        "road_id",
        "facility_name",
        "facility_type",
        "distance_m",
    }


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "path",
    [
        "/api/uri/road/R001",
        "/api/uii/project/P001",
        "/api/uoi/pair",
        "/api/decision/project/P001",
    ],
)
async def test_existing_index_endpoints_still_work(client, path):
    if path == "/api/uoi/pair":
        response = await client.get(path, params={"project_a": "P001", "project_b": "P002"})
    else:
        response = await client.get(path)
    assert response.status_code == 200


def test_geo_service_does_not_import_index_engines():
    import app.services.geo_service as geo_module

    source = open(geo_module.__file__, encoding="utf-8").read().lower()
    for term in [
        "uricalculationservice",
        "uiicalculationservice",
        "uoicalculationservice",
        "decisionsupportservice",
        "graphqueryservice",
    ]:
        assert term not in source


def test_graph_nodes_have_no_geometry_fields():
    for model in [
        graph_nodes.RoadNode,
        graph_nodes.ProjectNode,
        graph_nodes.FacilityNode,
        graph_nodes.DistrictNode,
    ]:
        field_names = set(model.model_fields)
        for forbidden in ("lat", "lng", "geometry", "coordinates", "coordinates_json"):
            assert forbidden not in field_names


def test_no_external_geo_integration():
    import app.api.geo as geo_api
    import app.services.geo_service as geo_module

    combined = (
        open(geo_api.__file__, encoding="utf-8").read()
        + open(geo_module.__file__, encoding="utf-8").read()
    ).lower()
    forbidden = [
        "requests",
        "httpx",
        "aiohttp",
        "osmnx",
        "geopandas",
        "shapely",
        "openstreetmap",
        "national data bank",
        "rcrc",
    ]
    for term in forbidden:
        assert term not in combined


def test_district_values_match_literal_list():
    # P1-RX (HD-01/HD-02): R002/R003/R004/R005/R008/R009/R011/R012 no longer
    # claim a real district their geometry never verified — each declares a
    # distinct unresolved-district sentinel instead (never a shared value,
    # to avoid a false UOI shared-district signal between them). The 8 real
    # OSM district polygons are unchanged and still fully cover the 4 roads
    # that do have a confirmed district.
    districts = sorted({row["district"] for row in _csv_rows("roads.csv")})
    unresolved = [d for d in districts if d.startswith("Unresolved Analytical Segment — R")]
    resolved = [d for d in districts if d not in unresolved]
    # Only R001/R006/R007/R010 (King Salman/Khalid/Fahd/Abdulaziz Road) kept
    # a confirmed real-district association; the OSM district polygons for
    # the other 4 (Al Malqa, Al Rabie, Al Sahafa, Al Yasmin) still exist and
    # are still a subset of EXPECTED_DISTRICTS, but no road currently claims
    # them.
    assert resolved == ["Al Aqiq", "Al Ghadeer", "Al Narjis", "Hittin"]
    assert set(resolved) <= set(EXPECTED_DISTRICTS)
    assert sorted(unresolved) == [
        f"Unresolved Analytical Segment — R{n:03d}"
        for n in (2, 3, 4, 5, 8, 9, 11, 12)
    ]
    district_rows = sorted(row["district_name"] for row in _csv_rows("district_geometries.csv"))
    assert district_rows == EXPECTED_DISTRICTS


@pytest.mark.asyncio
async def test_project_and_facility_coordinates_are_explicit_csv_values(geo_service):
    row = _csv_rows("project_locations.csv")[0]
    result = await geo_service.get_project_location(row["project_id"])
    assert result.location.lat == float(row["lat"])
    assert result.location.lng == float(row["lng"])
