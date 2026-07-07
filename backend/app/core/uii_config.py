"""Urban Impact Index configuration constants."""

W_ROAD_CRITICALITY = 20
W_DIRECT_TRAFFIC = 15
W_ADJACENT_TRAFFIC = 15
W_FACILITY_EXPOSURE = 15
W_DURATION = 10
W_PROJECT_TYPE = 15
W_COMPLAINT_SENSITIVITY = 5
W_DISTRICT_CONCENTRATION = 5

TRAFFIC_VOLUME_CAP = 3000
FREE_FLOW_SPEED_KMH = 80

CONGESTION_LEVEL_IMPACT_WEIGHTS: dict[str, float] = {
    "low": 0.1,
    "light": 0.1,
    "medium": 0.4,
    "moderate": 0.4,
    "high": 0.7,
    "severe": 1.0,
    "highway": 0.3,
    "unknown": 0.4,
}

TRAFFIC_PRESSURE_COMPONENT_WEIGHTS: dict[str, float] = {
    "volume": 0.45,
    "congestion": 0.35,
    "speed": 0.20,
}

ADJACENT_ROAD_DECAY_FACTOR = 0.6
MAX_ADJACENT_ROADS_CONSIDERED = 6

DURATION_SEVERITY_CAP_DAYS = 180
NEUTRAL_SCORE_MISSING_DURATION = 50

PROJECT_TYPE_SEVERITY: dict[str, int] = {
    "full_closure": 100,
    "excavation": 80,
    "resurfacing": 50,
    "utility_maintenance": 40,
    "minor_repair": 20,
    "unknown": 50,
    # Dataset aliases — resurfacing-like (50)
    "road_resurfacing": 50,
    "intersection_improvement": 50,
    # Dataset aliases — excavation-like (80)
    "pipeline_replacement": 80,
    "sidewalk_expansion": 80,
    "drainage_upgrade": 80,
    "road_widening": 80,
    "bridge_maintenance": 80,
    # Dataset aliases — utility maintenance-like (40)
    "cable_upgrade": 40,
    "fiber_installation": 40,
    "main_line_repair": 40,
    "streetlight_upgrade": 40,
    "5g_tower_installation": 40,
    "manhole_rehabilitation": 40,
    "hydrant_installation": 40,
    "substation_connection": 40,
    # Dataset aliases — minor repair-like (20)
    "pavement_marking": 20,
    "speed_bump_installation": 20,
    "median_landscaping": 20,
    "storm_drain_cleaning": 20,
    "leak_detection": 20,
}
PROJECT_TYPE_UNKNOWN_SEVERITY = 50

FACILITY_PROXIMITY_THRESHOLD_M = 500

FACILITY_TYPE_IMPACT_WEIGHTS: dict[str, int] = {
    "hospital": 20,
    "fire_station": 16,
    "school": 10,
    "police": 10,
    "mosque": 5,
    "other": 4,
}
FACILITY_UNKNOWN_TYPE_IMPACT_WEIGHT = 4
FACILITY_EXPOSURE_CAP = 70
NEUTRAL_SCORE_MISSING_FACILITY_DATA = 0

COMPLAINT_SENSITIVITY_LOOKBACK_MONTHS = 12

COMPLAINT_SEVERITY_WEIGHTS: dict[str, int] = {
    "low": 1,
    "medium": 2,
    "high": 4,
    "critical": 6,
}
COMPLAINT_SEVERITY_UNKNOWN_WEIGHT = 2
COMPLAINT_SENSITIVITY_CAP = 40

DISTRICT_CONCENTRATION_LOOKBACK_DAYS = 90
DISTRICT_CONCENTRATION_PER_PROJECT_POINTS = 15
DISTRICT_CONCENTRATION_CAP = 60

NEUTRAL_SCORE_MISSING_TRAFFIC = 50

DISTRICT_CONCENTRATION_ACTIVE_STATUSES = {"active", "in_progress", "planned"}

UII_BANDS: dict[str, tuple[int, int]] = {
    "Low": (0, 24),
    "Moderate": (25, 49),
    "High": (50, 69),
    "Severe": (70, 84),
    "Critical": (85, 100),
}

UII_WEIGHTS: dict[str, int] = {
    "road_criticality": W_ROAD_CRITICALITY,
    "direct_traffic": W_DIRECT_TRAFFIC,
    "adjacent_traffic": W_ADJACENT_TRAFFIC,
    "facility_exposure": W_FACILITY_EXPOSURE,
    "duration": W_DURATION,
    "project_type": W_PROJECT_TYPE,
    "complaint_sensitivity": W_COMPLAINT_SENSITIVITY,
    "district_concentration": W_DISTRICT_CONCENTRATION,
}
