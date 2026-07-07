"""Urban Coordination Opportunity Index configuration constants."""

W_SPATIAL = 25
W_TEMPORAL = 20
W_DISTRICT = 10
W_DISRUPTION = 15
W_FRAGILITY = 10
W_FACILITY = 10
W_TYPE_COMPAT = 10

SPATIAL_SAME_ROAD_SCORE = 100
SPATIAL_ADJACENT_ROAD_SCORE = 60
SPATIAL_NO_RELATION_SCORE = 0

TEMPORAL_NEAR_TIME_CAP_DAYS = 45

SHARED_FACILITY_POINTS_PER_MATCH = 20
SHARED_FACILITY_CAP = 60

TYPE_COMPAT_SAME_TIER = 80
TYPE_COMPAT_ADJACENT_TIER = 50
TYPE_COMPAT_DISTANT_TIER = 20
TYPE_COMPAT_UNKNOWN = 40

DEFAULT_TOP_N_CANDIDATES = 5

UOI_BANDS: dict[str, tuple[int, int]] = {
    "Low": (0, 24),
    "Moderate": (25, 49),
    "High": (50, 69),
    "Strong": (70, 84),
    "Critical": (85, 100),
}

UOI_WEIGHTS: dict[str, int] = {
    "spatial": W_SPATIAL,
    "temporal": W_TEMPORAL,
    "district": W_DISTRICT,
    "disruption": W_DISRUPTION,
    "fragility": W_FRAGILITY,
    "facility": W_FACILITY,
    "type_compat": W_TYPE_COMPAT,
}

FORBIDDEN_EXPLANATION_TERMS: list[str] = [
    "merge",
    "reschedule",
    "optimize",
    "solve",
    "solver",
    "execute",
    "cancel",
    "approve",
    "reject",
    "best plan",
    "final schedule",
    "optimal",
]

PROJECT_TYPE_TIERS: dict[str, int] = {
    "pavement_marking": 0,
    "speed_bump_installation": 0,
    "median_landscaping": 0,
    "storm_drain_cleaning": 0,
    "leak_detection": 0,
    "fiber_installation": 1,
    "cable_upgrade": 1,
    "main_line_repair": 1,
    "streetlight_upgrade": 1,
    "manhole_rehabilitation": 1,
    "hydrant_installation": 1,
    "substation_connection": 1,
    "5g_tower_installation": 1,
    "road_resurfacing": 2,
    "intersection_improvement": 2,
    "pipeline_replacement": 3,
    "sidewalk_expansion": 3,
    "drainage_upgrade": 3,
    "road_widening": 3,
    "bridge_maintenance": 3,
}
