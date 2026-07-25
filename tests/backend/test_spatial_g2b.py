"""G2-B spatial dataset validation tests."""

from __future__ import annotations

import csv
import json
import math
from pathlib import Path

import pytest

from app.models.facility import Facility
from app.models.geo import (
    DistrictGeometry,
    FacilityLocation,
    GeoAccuracyLevel,
    GeoSourceType,
    ProjectLocation,
    RoadGeometry,
)
from app.models.project import Project
from app.models.road import Road
from app.services.data_integrity import DataIntegrityService
from app.utils.csv_loader import load_csv_records

DATA_DIR = Path(__file__).resolve().parents[2] / "backend" / "app" / "data"
MANIFEST_PATH = DATA_DIR / "spatial_source_manifest.json"


def _rows(name: str) -> list[dict[str, str]]:
    with (DATA_DIR / name).open(encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


def _haversine_m(lng1: float, lat1: float, lng2: float, lat2: float) -> float:
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    x = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(min(1.0, x)))


def _point_to_road_m(lng: float, lat: float, record: RoadGeometry) -> float:
    lines = (
        [record.coordinates]
        if record.geometry_type == "LineString"
        else record.coordinates
    )
    best = float("inf")
    for line in lines:
        for i in range(len(line) - 1):
            a = line[i]
            b = line[i + 1]
            for step in range(0, 21):
                t = step / 20.0
                x = a[0] + (b[0] - a[0]) * t
                y = a[1] + (b[1] - a[1]) * t
                best = min(best, _haversine_m(lng, lat, x, y))
    return best


def _road_points(record: RoadGeometry) -> list[list[float]]:
    if record.geometry_type == "LineString":
        return record.coordinates
    return [pt for line in record.coordinates for pt in line]


def test_manifest_exists_and_covers_entities():
    assert MANIFEST_PATH.exists()
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    assert len(manifest["roads"]) == 12
    assert len(manifest["districts"]) == 8
    assert "Google Maps" not in json.dumps(manifest.get("roads"))
    assert manifest["source_provider"] == "OpenStreetMap"


def test_g2b_counts_and_sources():
    roads = load_csv_records("road_geometry.csv", RoadGeometry)
    projects = load_csv_records("project_locations.csv", ProjectLocation)
    facilities = load_csv_records("facility_locations.csv", FacilityLocation)
    districts = load_csv_records("district_geometries.csv", DistrictGeometry)

    assert len(roads) == 12
    assert len(projects) == 30
    assert len(facilities) == 20
    assert len(districts) == 8

    assert all(r.source_type == GeoSourceType.openstreetmap for r in roads)
    assert all(r.accuracy_level == GeoAccuracyLevel.source_aligned for r in roads)
    assert all(d.source_type == GeoSourceType.openstreetmap for d in districts)
    assert all(p.source_type == GeoSourceType.derived_prototype for p in projects)
    assert all(f.source_type == GeoSourceType.derived_prototype for f in facilities)


def test_no_old_three_point_synthetic_template():
    for record in load_csv_records("road_geometry.csv", RoadGeometry):
        points = _road_points(record)
        assert len(points) >= 6
        # old stubs were exactly 3 points with ~0.004 deg steps
        if record.geometry_type == "LineString":
            assert len(record.coordinates) != 3


def test_no_duplicate_marker_coordinates():
    projects = _rows("project_locations.csv")
    facilities = _rows("facility_locations.csv")
    p_keys = [(row["lat"], row["lng"]) for row in projects]
    f_keys = [(row["lat"], row["lng"]) for row in facilities]
    assert len(p_keys) == len(set(p_keys))
    assert len(f_keys) == len(set(f_keys))


def test_project_and_facility_near_associated_roads():
    roads = {r.road_id: r for r in load_csv_records("road_geometry.csv", RoadGeometry)}
    projects = load_csv_records("project_locations.csv", ProjectLocation)
    facilities = load_csv_records("facility_locations.csv", FacilityLocation)
    facility_dist = {
        f.facility_id: f.distance_m for f in load_csv_records("facilities.csv", Facility)
    }

    project_dists = []
    for project in projects:
        dist = _point_to_road_m(project.lng, project.lat, roads[project.road_id])
        project_dists.append(dist)
        assert dist < 80.0, f"{project.project_id} too far from {project.road_id}: {dist}"

    facility_dists = []
    for facility in facilities:
        dist = _point_to_road_m(facility.lng, facility.lat, roads[facility.road_id])
        facility_dists.append(dist)
        expected = float(facility_dist[facility.facility_id])
        assert dist < expected + 120.0, (
            f"{facility.facility_id} inconsistent with distance_m={expected}: {dist}"
        )

    assert sum(project_dists) / len(project_dists) < 40.0
    assert max(project_dists) < 80.0
    assert sum(facility_dists) / len(facility_dists) < 350.0


def test_road_way_ids_are_disjoint_for_critical_pairs():
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    by_id = {road["road_id"]: set(road.get("osm_object_ids") or []) for road in manifest["roads"]}
    assert by_id["R001"].isdisjoint(by_id["R009"])
    assert by_id["R007"].isdisjoint(by_id["R010"])


def test_approved_road_names_updated():
    # P1-RX (HD-01): R005/R012 carried real Riyadh road names over geometry
    # that never touched their claimed district (0% intersection, per the
    # forensic audit's geometry validation) and were generalized to
    # prototype analytical segments. R006/R007/R010 kept confirmed
    # geometry/district matches and remain real-named.
    roads = {r.road_id: r.road_name for r in load_csv_records("roads.csv", Road)}
    assert roads["R005"] == "Prototype Analytical Corridor 05"
    assert roads["R006"] == "King Khalid Road"
    assert roads["R007"] == "King Fahd Road"
    assert roads["R010"] == "King Abdulaziz Road"
    assert roads["R012"] == "Prototype Analytical Corridor 12"


def test_districts_have_polygons():
    for district in load_csv_records("district_geometries.csv", DistrictGeometry):
        assert district.geometry_type in {"Polygon", "MultiPolygon"}
        assert district.coordinates_json
        parsed = json.loads(district.coordinates_json)
        assert isinstance(parsed, list) and parsed


def test_data_integrity_still_passes():
    DataIntegrityService().validate_all()


def test_referential_ids_preserved():
    roads = {r.road_id for r in load_csv_records("roads.csv", Road)}
    projects = {p.project_id: p for p in load_csv_records("projects.csv", Project)}
    facilities = {f.facility_id: f for f in load_csv_records("facilities.csv", Facility)}
    assert {r.road_id for r in load_csv_records("road_geometry.csv", RoadGeometry)} == roads
    for row in load_csv_records("project_locations.csv", ProjectLocation):
        assert row.road_id == projects[row.project_id].road_id
    for row in load_csv_records("facility_locations.csv", FacilityLocation):
        assert row.road_id == facilities[row.facility_id].road_id


@pytest.mark.asyncio
async def test_geo_api_returns_repaired_geometry(client):
    roads = (await client.get("/api/geo/roads")).json()
    assert len(roads) == 12
    assert roads[0]["geometry"]["type"] in {"LineString", "MultiLineString"}
    assert roads[0]["metadata"]["source_type"] == "openstreetmap"

    districts = (await client.get("/api/geo/districts")).json()
    assert len(districts) == 8
    assert districts[0]["geometry"]["type"] in {"Polygon", "MultiPolygon", "Point"}
    assert "centroid" in districts[0]

    projects = (await client.get("/api/geo/projects")).json()
    assert projects[0]["metadata"]["source_type"] == "derived_prototype"
