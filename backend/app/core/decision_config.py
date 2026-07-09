"""Municipal Decision Support Layer configuration constants."""

from app.core import uii_config, uoi_config, uri_config

# Thresholds mirror existing prototype band boundaries:
# - URI Fair band starts at 60 (scores below 60 are fragile/poor reliability)
# - UII Severe band starts at 70 (high disruption review zone)
# - UOI Strong band starts at 70 (strong coordination opportunity zone)
FRAGILE_ROAD_URI_THRESHOLD = uri_config.URI_BANDS["Fair"][0]
HIGH_DISRUPTION_UII_THRESHOLD = uii_config.UII_BANDS["Severe"][0]
STRONG_COORDINATION_UOI_THRESHOLD = uoi_config.UOI_BANDS["Strong"][0]

PRIMARY_FLAG_PRIORITY_ORDER: list[str] = [
    "TrafficManagementReviewFlag",
    "CoordinationReviewFlag",
    "PublicCommunicationPriorityFlag",
    "FragileRoadImpactFlag",
    "MonitoringPriorityFlag",
    "NormalMonitoringFlag",
]

ALLOWED_FLAG_TYPES: list[str] = [
    "FragileRoadImpactFlag",
    "TrafficManagementReviewFlag",
    "PublicCommunicationPriorityFlag",
    "CoordinationReviewFlag",
    "MonitoringPriorityFlag",
    "NormalMonitoringFlag",
]

FORBIDDEN_DECISION_EXPLANATION_TERMS: list[str] = [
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
    "recommend",
    "recommendation",
    "should be scheduled",
    "the system decided",
    "decided",
]
