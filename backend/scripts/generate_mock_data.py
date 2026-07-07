"""One-off script to generate consistent mock CSV datasets for Phase 2."""

from __future__ import annotations

import csv
from datetime import date, timedelta
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[1] / "app" / "data"

ROADS = [
    ("R001", "King Salman Road (North Section)", "Al Narjis", 4.2, 6, 3, "2024-06-15", "arterial"),
    ("R002", "Al Thumama Road", "Al Malqa", 3.8, 4, 5, "2023-11-20", "arterial"),
    ("R003", "Abu Bakr Al Siddiq Road", "Al Sahafa", 2.5, 4, 7, "2022-08-10", "collector"),
    ("R004", "Prince Mohammed bin Salman Road", "Al Yasmin", 5.1, 6, 2, "2025-01-08", "arterial"),
    ("R005", "Al Olaya Northern Link", "Al Rabie", 3.2, 4, 4, "2024-03-22", "collector"),
    ("R006", "Hittin Boulevard", "Hittin", 2.8, 4, 6, "2023-05-14", "collector"),
    ("R007", "Al Aqiq Street", "Al Aqiq", 1.9, 2, 8, "2021-12-01", "local"),
    ("R008", "Imam Saud bin Faisal Road", "Al Narjis", 3.5, 4, 4, "2024-09-30", "arterial"),
    ("R009", "Northern Ring Road Connector", "Al Malqa", 6.0, 8, 1, "2025-02-18", "highway"),
    ("R010", "Al Ghadeer Parkway", "Al Ghadeer", 2.2, 2, 9, "2020-07-25", "local"),
    ("R011", "Anas bin Malik Road", "Al Sahafa", 3.0, 4, 5, "2023-08-17", "collector"),
    ("R012", "Prince Turki bin Abdulaziz Road", "Al Yasmin", 4.5, 6, 3, "2024-11-05", "arterial"),
]

ROAD_IDS = [road[0] for road in ROADS]

PROJECTS = [
    ("P001", "R001", "Municipality", "road_resurfacing", "2025-03-01", "2025-06-30", "high", "in_progress", 4200000),
    ("P002", "R001", "Water", "pipeline_replacement", "2025-04-15", "2025-08-15", "critical", "planned", 6800000),
    ("P003", "R001", "Electricity", "cable_upgrade", "2025-05-01", "2025-07-31", "medium", "planned", 3100000),
    ("P004", "R002", "Municipality", "sidewalk_expansion", "2025-02-10", "2025-05-10", "medium", "in_progress", 1900000),
    ("P005", "R002", "Telecom", "fiber_installation", "2025-03-20", "2025-04-20", "low", "completed", 850000),
    ("P006", "R002", "Sewage", "drainage_upgrade", "2025-06-01", "2025-10-31", "high", "planned", 5400000),
    ("P007", "R003", "Municipality", "intersection_improvement", "2025-01-15", "2025-04-15", "high", "in_progress", 2700000),
    ("P008", "R003", "Water", "main_line_repair", "2025-02-01", "2025-03-15", "critical", "completed", 1200000),
    ("P009", "R003", "Electricity", "streetlight_upgrade", "2025-04-01", "2025-05-30", "medium", "planned", 980000),
    ("P010", "R004", "Municipality", "road_widening", "2025-05-15", "2025-12-31", "critical", "planned", 12500000),
    ("P011", "R004", "Telecom", "5g_tower_installation", "2025-03-01", "2025-03-31", "low", "completed", 650000),
    ("P012", "R004", "Sewage", "manhole_rehabilitation", "2025-06-15", "2025-09-15", "high", "planned", 3800000),
    ("P013", "R005", "Municipality", "pavement_marking", "2025-02-20", "2025-03-20", "low", "completed", 320000),
    ("P014", "R005", "Water", "hydrant_installation", "2025-04-10", "2025-05-10", "medium", "in_progress", 450000),
    ("P015", "R005", "Electricity", "substation_connection", "2025-07-01", "2025-09-30", "high", "planned", 7200000),
    ("P016", "R006", "Municipality", "road_resurfacing", "2025-03-15", "2025-06-15", "high", "in_progress", 2600000),
    ("P017", "R006", "Sewage", "pipeline_replacement", "2025-04-01", "2025-07-01", "critical", "planned", 4900000),
    ("P018", "R007", "Municipality", "speed_bump_installation", "2025-01-10", "2025-02-10", "low", "completed", 180000),
    ("P019", "R007", "Telecom", "fiber_installation", "2025-05-01", "2025-06-01", "low", "planned", 420000),
    ("P020", "R008", "Municipality", "median_landscaping", "2025-04-01", "2025-07-31", "medium", "in_progress", 1500000),
    ("P021", "R008", "Water", "pipeline_replacement", "2025-03-01", "2025-08-31", "high", "planned", 5600000),
    ("P022", "R008", "Electricity", "cable_upgrade", "2025-05-15", "2025-08-15", "medium", "planned", 2900000),
    ("P023", "R009", "Municipality", "bridge_maintenance", "2025-06-01", "2025-11-30", "critical", "planned", 8900000),
    ("P024", "R009", "Sewage", "storm_drain_cleaning", "2025-02-01", "2025-03-31", "medium", "completed", 760000),
    ("P025", "R010", "Municipality", "road_resurfacing", "2025-07-01", "2025-09-30", "medium", "planned", 1100000),
    ("P026", "R010", "Water", "leak_detection", "2025-03-15", "2025-04-15", "high", "completed", 290000),
    ("P027", "R011", "Municipality", "intersection_improvement", "2025-05-01", "2025-08-31", "high", "planned", 3400000),
    ("P028", "R011", "Electricity", "streetlight_upgrade", "2025-04-15", "2025-06-15", "medium", "in_progress", 870000),
    ("P029", "R012", "Municipality", "road_widening", "2025-08-01", "2026-02-28", "critical", "planned", 14200000),
    ("P030", "R012", "Telecom", "fiber_installation", "2025-06-01", "2025-07-31", "low", "planned", 1100000),
]

COMPLAINT_CATEGORIES = [
    "pothole",
    "flooding",
    "street_lighting",
    "traffic_signal",
    "road_damage",
    "construction_noise",
    "debris",
    "sidewalk_obstruction",
]
SEVERITIES = ["low", "medium", "high", "critical"]
STATUSES = ["open", "in_review", "resolved", "closed"]

COMPLAINTS: list[tuple[str, str, str, str, str, str]] = []
for index in range(1, 81):
    road_id = ROAD_IDS[(index - 1) % len(ROAD_IDS)]
    complaint_date = date(2024, 6, 1) + timedelta(days=(index * 3) % 300)
    category = COMPLAINT_CATEGORIES[index % len(COMPLAINT_CATEGORIES)]
    severity = SEVERITIES[index % len(SEVERITIES)]
    status = STATUSES[index % len(STATUSES)]
    COMPLAINTS.append(
        (f"C{index:03d}", road_id, complaint_date.isoformat(), category, severity, status)
    )

FACILITIES = [
    ("F001", "R001", "King Salman Medical Complex", "hospital", 120),
    ("F002", "R001", "Al Narjis Primary School", "school", 85),
    ("F003", "R002", "Al Malqa Fire Station 12", "fire_station", 45),
    ("F004", "R002", "North Riyadh Police Station", "police", 60),
    ("F005", "R003", "Al Sahafa Mosque", "mosque", 30),
    ("F006", "R003", "Al Sahafa International School", "school", 95),
    ("F007", "R004", "Prince Mohammed Health Center", "hospital", 150),
    ("F008", "R004", "Al Yasmin Elementary School", "school", 70),
    ("F009", "R005", "Al Rabie Community Mosque", "mosque", 40),
    ("F010", "R005", "Al Rabie Civil Defense Unit", "fire_station", 55),
    ("F011", "R006", "Hittin Police Outpost", "police", 35),
    ("F012", "R006", "Hittin Secondary School", "school", 110),
    ("F013", "R007", "Al Aqiq Neighborhood Mosque", "mosque", 25),
    ("F014", "R008", "Imam Saud Medical Clinic", "hospital", 200),
    ("F015", "R008", "Al Narjis Fire Station 8", "fire_station", 80),
    ("F016", "R009", "Northern Ring Emergency Center", "hospital", 300),
    ("F017", "R009", "Ring Road Police Patrol Base", "police", 180),
    ("F018", "R010", "Al Ghadeer Primary School", "school", 65),
    ("F019", "R010", "Al Ghadeer Mosque", "mosque", 20),
    ("F020", "R011", "Anas bin Malik Health Center", "hospital", 90),
]

TRAFFIC_HOURS = [6, 7, 8, 9, 12, 13, 17, 18, 19, 20, 22]
TRAFFIC_PROFILES: dict[str, list[tuple[int, int, float, str]]] = {
    "R001": [(6, 1200, 55.0, "moderate"), (8, 2800, 28.0, "heavy"), (17, 3200, 22.0, "severe"), (20, 1800, 42.0, "moderate")],
    "R002": [(7, 980, 48.0, "moderate"), (8, 2100, 32.0, "heavy"), (18, 2400, 25.0, "severe"), (19, 1600, 38.0, "moderate")],
    "R003": [(8, 1500, 35.0, "heavy"), (12, 1100, 40.0, "moderate"), (17, 1700, 30.0, "heavy"), (18, 1900, 28.0, "heavy")],
    "R004": [(7, 1400, 50.0, "moderate"), (8, 3100, 24.0, "severe"), (9, 2600, 30.0, "heavy"), (18, 3500, 18.0, "severe")],
    "R005": [(8, 1100, 42.0, "moderate"), (13, 900, 45.0, "moderate"), (17, 1300, 36.0, "heavy"), (19, 1000, 40.0, "moderate")],
    "R006": [(7, 850, 46.0, "moderate"), (8, 1600, 34.0, "heavy"), (17, 1800, 29.0, "heavy"), (20, 950, 44.0, "moderate")],
    "R007": [(8, 620, 38.0, "moderate"), (12, 480, 42.0, "light"), (17, 720, 35.0, "moderate"), (19, 540, 40.0, "light")],
    "R008": [(7, 1050, 52.0, "moderate"), (8, 2200, 30.0, "heavy"), (18, 2500, 26.0, "severe"), (19, 1700, 34.0, "heavy")],
    "R009": [(6, 1800, 72.0, "light"), (8, 4200, 45.0, "moderate"), (17, 4800, 38.0, "heavy"), (18, 5100, 32.0, "heavy")],
    "R010": [(8, 450, 32.0, "light"), (12, 380, 35.0, "light"), (17, 520, 30.0, "light"), (19, 410, 33.0, "light")],
    "R011": [(8, 1300, 36.0, "heavy"), (12, 1000, 40.0, "moderate"), (17, 1500, 32.0, "heavy"), (18, 1650, 28.0, "heavy")],
    "R012": [(7, 1250, 48.0, "moderate"), (8, 2900, 26.0, "severe"), (17, 3100, 22.0, "severe"), (20, 1900, 38.0, "moderate")],
}


def write_roads() -> None:
    with (DATA_DIR / "roads.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(
            [
                "road_id",
                "road_name",
                "district",
                "length_km",
                "lanes",
                "surface_age_years",
                "last_maintenance",
                "road_type",
            ]
        )
        writer.writerows(ROADS)


def write_projects() -> None:
    with (DATA_DIR / "projects.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(
            [
                "project_id",
                "road_id",
                "agency",
                "project_type",
                "planned_start",
                "planned_end",
                "priority",
                "status",
                "estimated_cost",
            ]
        )
        writer.writerows(PROJECTS)


def write_complaints() -> None:
    with (DATA_DIR / "complaints.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["complaint_id", "road_id", "date", "category", "severity", "status"])
        writer.writerows(COMPLAINTS)


def write_facilities() -> None:
    with (DATA_DIR / "facilities.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["facility_id", "road_id", "facility_name", "facility_type", "distance_m"])
        writer.writerows(FACILITIES)


def write_traffic() -> None:
    with (DATA_DIR / "traffic.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["road_id", "hour", "traffic_volume", "average_speed", "congestion_level"])
        for road_id, profiles in TRAFFIC_PROFILES.items():
            for hour, volume, speed, congestion in profiles:
                writer.writerow([road_id, hour, volume, speed, congestion])


def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    write_roads()
    write_projects()
    write_complaints()
    write_facilities()
    write_traffic()
    print(f"Generated datasets in {DATA_DIR}")


if __name__ == "__main__":
    main()
