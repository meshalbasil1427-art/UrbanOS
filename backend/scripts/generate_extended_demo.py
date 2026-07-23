"""Generate the deterministic extended-demo Rased dataset profile.

Seed: 20260723. Baseline CSV files are copied byte-for-byte, then prototype
records are appended in a separate profile directory. The generated geography
is approximate demonstration data, not official municipal GIS.
"""

from __future__ import annotations

import csv
import json
import random
import shutil
from datetime import date, timedelta
from pathlib import Path

SEED = 20260723
ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "app" / "data"
TARGET = SOURCE / "profiles" / "extended_demo"
CSV_FILES = (
    "roads.csv",
    "projects.csv",
    "facilities.csv",
    "complaints.csv",
    "traffic.csv",
    "road_adjacency.csv",
    "road_geometry.csv",
    "project_locations.csv",
    "facility_locations.csv",
    "district_geometries.csv",
)

DISTRICTS = (
    ("Al Arid", 24.895, 46.640),
    ("Qurtubah", 24.820, 46.755),
    ("Al Wadi", 24.795, 46.690),
    ("Al Nuzha", 24.755, 46.705),
)

ROADS = (
    ("R013", "Al Arid Main Corridor", "Al Arid", "collector"),
    ("R014", "Al Arid Northern Link", "Al Arid", "arterial"),
    ("R015", "Qurtubah Avenue", "Qurtubah", "arterial"),
    ("R016", "Khalid bin Al Walid Road Sector", "Qurtubah", "collector"),
    ("R017", "Al Wadi Corridor", "Al Wadi", "collector"),
    ("R018", "Uthman bin Affan Road Sector", "Al Wadi", "arterial"),
    ("R019", "Al Nuzha Main Street", "Al Nuzha", "collector"),
    ("R020", "Eastern Ring Connector Sector", "Al Nuzha", "highway"),
)

PROJECT_TYPES = (
    "road_resurfacing",
    "pipeline_replacement",
    "intersection_improvement",
    "fiber_installation",
    "drainage_upgrade",
    "streetlight_upgrade",
    "road_widening",
)
AGENCIES = ("Municipality", "Water", "Electricity", "Telecom", "Sewage")
FACILITY_TYPES = ("school", "mosque", "hospital", "fire_station")


def append_rows(path: Path, rows: list[dict[str, object]]) -> None:
    with path.open("r", encoding="utf-8", newline="") as handle:
        fieldnames = next(csv.reader(handle))
    with path.open("a", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames, lineterminator="\n")
        writer.writerows(rows)


def square_polygon(lat: float, lng: float, size: float = 0.018) -> list[list[list[float]]]:
    return [[
        [lng - size, lat - size],
        [lng + size, lat - size],
        [lng + size, lat + size],
        [lng - size, lat + size],
        [lng - size, lat - size],
    ]]


def main() -> None:
    rng = random.Random(SEED)
    TARGET.mkdir(parents=True, exist_ok=True)
    for filename in CSV_FILES:
        shutil.copyfile(SOURCE / filename, TARGET / filename)
    shutil.copyfile(SOURCE / "spatial_source_manifest.json", TARGET / "spatial_source_manifest.json")

    district_centers = {name: (lat, lng) for name, lat, lng in DISTRICTS}
    road_centers: dict[str, tuple[float, float]] = {}
    road_rows: list[dict[str, object]] = []
    geometry_rows: list[dict[str, object]] = []
    for index, (road_id, road_name, district, road_type) in enumerate(ROADS):
        center_lat, center_lng = district_centers[district]
        offset = (index % 2) * 0.012 - 0.006
        lat = center_lat + offset
        lng = center_lng + (0.005 if index % 2 else -0.005)
        road_centers[road_id] = (lat, lng)
        points = [[lng - 0.016, lat - 0.010], [lng, lat], [lng + 0.016, lat + 0.010]]
        road_rows.append({
            "road_id": road_id,
            "road_name": road_name,
            "district": district,
            "length_km": round(2.6 + index * 0.32, 1),
            "lanes": 2 if road_id == "R013" else 8 if road_type == "highway" else 6 if road_type == "arterial" else 4,
            "surface_age_years": 12 if road_id == "R013" else 2 + index % 6,
            "last_maintenance": "2019-02-15" if road_id == "R013" else f"202{1 + index % 4}-0{1 + index % 8}-15",
            "road_type": road_type,
        })
        geometry_rows.append({
            "road_id": road_id,
            "geometry_type": "LineString",
            "coordinates_json": json.dumps(points, separators=(",", ":")),
            "source_type": "derived_prototype",
            "accuracy_level": "approximate",
            "geometry_source_note": "Deterministic extended-demo corridor geometry; not official municipal GIS.",
        })
    append_rows(TARGET / "roads.csv", road_rows)
    append_rows(TARGET / "road_geometry.csv", geometry_rows)

    district_rows = [{
        "district_name": name,
        "centroid_lat": lat,
        "centroid_lng": lng,
        "geometry_type": "Polygon",
        "coordinates_json": json.dumps(square_polygon(lat, lng), separators=(",", ":")),
        "source_type": "derived_prototype",
        "accuracy_level": "approximate",
        "geometry_source_note": "Deterministic extended-demo district envelope; not an official boundary.",
    } for name, lat, lng in DISTRICTS]
    append_rows(TARGET / "district_geometries.csv", district_rows)

    project_rows: list[dict[str, object]] = []
    project_location_rows: list[dict[str, object]] = []
    start_base = date(2025, 7, 1)
    for offset in range(25):
        project_id = f"P{31 + offset:03d}"
        road_id = ROADS[offset % len(ROADS)][0]
        center_lat, center_lng = road_centers[road_id]
        project_type = "road_widening" if project_id == "P031" else PROJECT_TYPES[offset % len(PROJECT_TYPES)]
        start = start_base + timedelta(days=(offset % 10) * 12)
        duration = 190 if project_id == "P031" else 45 + (offset % 6) * 25
        project_rows.append({
            "project_id": project_id,
            "road_id": road_id,
            "agency": AGENCIES[offset % len(AGENCIES)],
            "project_type": project_type,
            "planned_start": start.isoformat(),
            "planned_end": (start + timedelta(days=duration)).isoformat(),
            "priority": "critical" if project_id == "P031" else ("high" if offset % 4 == 0 else "medium"),
            "status": "planned" if project_id == "P031" or offset % 3 else "in_progress",
            "estimated_cost": 1_100_000 + offset * 275_000,
        })
        jitter = (offset // len(ROADS) - 1) * 0.0022
        project_location_rows.append({
            "project_id": project_id,
            "road_id": road_id,
            "lat": round(center_lat + jitter, 6),
            "lng": round(center_lng + jitter * 0.8, 6),
            "source_type": "derived_prototype",
            "accuracy_level": "approximate",
            "geometry_source_note": "Deterministic extended-demo project location; not an official project coordinate.",
        })
    append_rows(TARGET / "projects.csv", project_rows)
    append_rows(TARGET / "project_locations.csv", project_location_rows)

    facility_rows: list[dict[str, object]] = []
    facility_location_rows: list[dict[str, object]] = []
    for offset in range(16):
        facility_id = f"F{21 + offset:03d}"
        road_id = "R013" if offset < 4 else ROADS[(offset - 4) % len(ROADS)][0]
        center_lat, center_lng = road_centers[road_id]
        facility_type = ("hospital", "hospital", "hospital", "fire_station")[offset] if offset < 4 else FACILITY_TYPES[offset % len(FACILITY_TYPES)]
        facility_rows.append({
            "facility_id": facility_id,
            "road_id": road_id,
            "facility_name": f"Extended Demo {facility_type.replace('_', ' ').title()} {offset + 1}",
            "facility_type": facility_type,
            "distance_m": 35 + (offset % 5) * 25,
        })
        angle = (offset % 8) * 0.785398
        facility_location_rows.append({
            "facility_id": facility_id,
            "road_id": road_id,
            "lat": round(center_lat + 0.0015 * __import__("math").sin(angle), 6),
            "lng": round(center_lng + 0.0015 * __import__("math").cos(angle), 6),
            "source_type": "derived_prototype",
            "accuracy_level": "approximate",
            "geometry_source_note": "Deterministic extended-demo facility location; not an official facility coordinate.",
        })
    append_rows(TARGET / "facilities.csv", facility_rows)
    append_rows(TARGET / "facility_locations.csv", facility_location_rows)

    complaint_rows = []
    for offset in range(64):
        complaint_rows.append({
            "complaint_id": f"C{81 + offset:03d}",
            "road_id": ROADS[offset % len(ROADS)][0],
            "date": (date(2025, 1, 1) + timedelta(days=offset * 3)).isoformat(),
            "category": ("construction_noise", "traffic_signal", "road_damage", "access_disruption")[offset % 4],
            "severity": "high" if offset % 5 == 0 else "medium",
            "status": "open" if offset % 3 == 0 else "in_review",
        })
    append_rows(TARGET / "complaints.csv", complaint_rows)

    traffic_rows = []
    for road_id, *_ in ROADS:
        for hour, volume_factor, speed in ((6, 0.74, 44), (8, 1.0, 24), (13, 0.58, 51), (18, 0.92, 29)):
            volume = int((1_900 + rng.randint(0, 750)) * volume_factor)
            traffic_rows.append({
                "road_id": road_id,
                "hour": hour,
                "traffic_volume": volume,
                "average_speed": speed - rng.randint(0, 6),
                "congestion_level": "severe" if hour in (8, 18) else "moderate" if hour == 6 else "low",
            })
    append_rows(TARGET / "traffic.csv", traffic_rows)

    adjacency_rows = []
    for index, (road_id, *_rest) in enumerate(ROADS):
        adjacency_rows.append({
            "source_road_id": road_id,
            "target_road_id": ROADS[(index + 1) % len(ROADS)][0],
            "connection_type": "prototype_corridor_link",
            "distance_m": 220 + index * 35,
        })
    adjacency_rows.extend([
        {"source_road_id": "R013", "target_road_id": "R003", "connection_type": "prototype_corridor_link", "distance_m": 480},
        {"source_road_id": "R018", "target_road_id": "R011", "connection_type": "prototype_corridor_link", "distance_m": 360},
    ])
    append_rows(TARGET / "road_adjacency.csv", adjacency_rows)

    manifest_path = TARGET / "spatial_source_manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    manifest["dataset_profile"] = "extended_demo"
    manifest["generator_seed"] = SEED
    manifest["prototype_disclosure"] = "Generated project, facility, complaint, and added geography records are deterministic model data for proof of concept."
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
