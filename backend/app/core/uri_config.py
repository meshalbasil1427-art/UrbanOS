"""Urban Reliability Index configuration constants."""

W_AGE = 20
W_MAINTENANCE = 15
W_COMPLAINTS = 20
W_TRAFFIC = 15
W_PROJECT_ACTIVITY = 10
W_FACILITY = 10
W_ROAD_TYPE = 10

AGE_CAP_YEARS = 25
MAINTENANCE_CAP_MONTHS = 60
COMPLAINT_LOOKBACK_MONTHS = 12

COMPLAINT_SEVERITY_WEIGHTS: dict[str, int] = {
    "low": 1,
    "medium": 2,
    "high": 4,
    "critical": 6,
}
COMPLAINT_SEVERITY_UNKNOWN_WEIGHT = 2
COMPLAINT_POINTS_CAP = 40

TRAFFIC_VOLUME_CAP = 3000
FREE_FLOW_SPEED_KMH = 80

CONGESTION_LEVEL_ALIASES: dict[str, str] = {
    "low": "light",
    "free": "light",
    "medium": "moderate",
    "heavy": "high",
    "critical": "severe",
}

CONGESTION_LEVEL_WEIGHTS: dict[str, float] = {
    "light": 0.1,
    "moderate": 0.4,
    "high": 0.7,
    "severe": 1.0,
}
CONGESTION_UNKNOWN_WEIGHT = 0.4


def normalize_congestion_level(value: object) -> str:
    """Return the canonical congestion level used by URI calculations."""
    normalized = str(value).strip().lower().replace("-", "_").replace(" ", "_")
    return CONGESTION_LEVEL_ALIASES.get(normalized, normalized)


def congestion_level_weight(value: object) -> float:
    """Resolve a traffic label to its stress weight with a safe neutral fallback."""
    normalized = normalize_congestion_level(value)
    return CONGESTION_LEVEL_WEIGHTS.get(normalized, CONGESTION_UNKNOWN_WEIGHT)


TRAFFIC_STRESS_VOLUME_WEIGHT = 0.45
TRAFFIC_STRESS_CONGESTION_WEIGHT = 0.35
TRAFFIC_STRESS_SPEED_WEIGHT = 0.20

PROJECT_ACTIVE_PENALTY = 40
PROJECT_PLANNED_30_DAYS_PENALTY = 25
PROJECT_PLANNED_60_DAYS_PENALTY = 15
PROJECT_ACTIVITY_PENALTY_CAP = 70
PROJECT_ACTIVE_STATUSES = {"active", "in_progress"}
PROJECT_COMPLETED_STATUSES = {"completed"}
PROJECT_CANCELLED_STATUSES = {"cancelled"}

FACILITY_PROXIMITY_THRESHOLD_M = 500

FACILITY_TYPE_PENALTIES: dict[str, int] = {
    "hospital": 15,
    "fire_station": 12,
    "school": 8,
    "police": 8,
    "mosque": 4,
    "other": 3,
}
FACILITY_UNKNOWN_TYPE_PENALTY = 3
FACILITY_PENALTY_CAP = 60

ROAD_TYPE_SCORES: dict[str, int] = {
    "main": 80,
    "arterial": 80,
    "primary": 80,
    "secondary": 90,
    "collector": 90,
    "local": 100,
    "highway": 80,
    "unknown": 90,
}

NEUTRAL_SCORE_MISSING_AGE = 70
NEUTRAL_SCORE_MISSING_MAINTENANCE = 70
NEUTRAL_SCORE_MISSING_TRAFFIC = 75

URI_BANDS: dict[str, tuple[int, int]] = {
    "Critical": (0, 39),
    "Poor": (40, 59),
    "Fair": (60, 74),
    "Good": (75, 89),
    "Excellent": (90, 100),
}

URI_WEIGHTS: dict[str, int] = {
    "age": W_AGE,
    "maintenance": W_MAINTENANCE,
    "complaints": W_COMPLAINTS,
    "traffic": W_TRAFFIC,
    "project_activity": W_PROJECT_ACTIVITY,
    "facility": W_FACILITY,
    "road_type": W_ROAD_TYPE,
}
