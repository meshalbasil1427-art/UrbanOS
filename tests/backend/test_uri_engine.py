"""Urban Reliability Index engine tests."""

import csv
from datetime import date
from pathlib import Path
from types import SimpleNamespace

import pytest

from app.core import uri_config as cfg
from app.core.dependencies import get_uri_calculation_service
from app.graph.store import GraphStore
from app.schemas.uri import URISubScoreBreakdown
from app.services.uri_calculation_service import URICalculationService

TRAFFIC_CSV = Path(__file__).resolve().parents[2] / "backend" / "app" / "data" / "traffic.csv"


def _neighbor(node_type: str, **attrs):
    payload = {"node_type": node_type, **attrs}
    return SimpleNamespace(node_id="node:test", attributes=payload)


def _neighbors(*items):
    return SimpleNamespace(neighbors=list(items), edges=[])


@pytest.fixture
def uri_service():
    return get_uri_calculation_service()


def test_uri_weights_sum_to_100():
    assert sum(cfg.URI_WEIGHTS.values()) == 100


def test_age_score_boundaries(uri_service):
    service: URICalculationService = uri_service
    assert service.calculate_age_score({"surface_age_years": 0})[0] == 100.0
    assert service.calculate_age_score({"surface_age_years": cfg.AGE_CAP_YEARS})[0] == 0.0
    assert service.calculate_age_score({"surface_age_years": cfg.AGE_CAP_YEARS + 1})[0] == 0.0
    score, notes = service.calculate_age_score({})
    assert score == float(cfg.NEUTRAL_SCORE_MISSING_AGE)
    assert notes


def test_maintenance_score(uri_service):
    service: URICalculationService = uri_service
    ref = date(2025, 6, 1)
    recent_score, _ = service.calculate_maintenance_score({"last_maintenance": "2025-05-01"}, ref)
    assert recent_score > 90
    old_score, _ = service.calculate_maintenance_score({"last_maintenance": "2018-01-01"}, ref)
    assert old_score == 0.0
    missing_score, notes = service.calculate_maintenance_score({}, ref)
    assert missing_score == float(cfg.NEUTRAL_SCORE_MISSING_MAINTENANCE)
    assert notes


def test_complaint_score(uri_service):
    service: URICalculationService = uri_service
    ref = date(2025, 6, 1)
    assert service.calculate_complaint_score(_neighbors(), ref)[0] == 100.0

    complaints = _neighbors(
        _neighbor("ComplaintNode", severity="critical", date="2025-01-01"),
        _neighbor("ComplaintNode", severity="high", date="2025-02-01"),
    )
    reduced, _ = service.calculate_complaint_score(complaints, ref)
    assert reduced < 100.0

    capped_neighbors = _neighbors(
        *[
            _neighbor("ComplaintNode", severity="critical", date="2025-01-01")
            for _ in range(20)
        ]
    )
    capped, _ = service.calculate_complaint_score(capped_neighbors, ref)
    assert capped == 0.0

    invalid_date_neighbors = _neighbors(
        _neighbor("ComplaintNode", severity="low", date="not-a-date"),
    )
    score, notes = service.calculate_complaint_score(invalid_date_neighbors, ref)
    assert score < 100.0
    assert any("unparseable dates" in note for note in notes)


def test_traffic_stress_score(uri_service):
    service: URICalculationService = uri_service
    low = _neighbors(_neighbor("TrafficRecordNode", traffic_volume=500, average_speed=70, congestion_level="low"))
    high = _neighbors(
        _neighbor("TrafficRecordNode", traffic_volume=3000, average_speed=20, congestion_level="severe")
    )
    low_score, _ = service.calculate_traffic_stress_score(low)
    high_score, _ = service.calculate_traffic_stress_score(high)
    assert low_score > high_score

    missing_score, notes = service.calculate_traffic_stress_score(_neighbors())
    assert missing_score == float(cfg.NEUTRAL_SCORE_MISSING_TRAFFIC)
    assert notes


def test_all_dataset_traffic_labels_have_authoritative_weights(uri_service):
    with TRAFFIC_CSV.open(encoding="utf-8", newline="") as handle:
        dataset_labels = {
            row["congestion_level"].strip().lower() for row in csv.DictReader(handle)
        }

    assert dataset_labels == {"light", "moderate", "high", "heavy", "severe"}
    expected_weights = {
        "light": 0.1,
        "moderate": 0.4,
        "high": 0.7,
        "heavy": 0.7,
        "severe": 1.0,
    }
    assert {
        label: cfg.congestion_level_weight(label) for label in sorted(dataset_labels)
    } == expected_weights

    service: URICalculationService = uri_service
    common = {"traffic_volume": 2000, "average_speed": 35}
    high_score, _ = service.calculate_traffic_stress_score(
        _neighbors(_neighbor("TrafficRecordNode", congestion_level="high", **common))
    )
    heavy_score, _ = service.calculate_traffic_stress_score(
        _neighbors(_neighbor("TrafficRecordNode", congestion_level=" HEAVY ", **common))
    )
    assert heavy_score == high_score


def test_unknown_traffic_label_uses_safe_neutral_weight():
    assert cfg.normalize_congestion_level("unexpected label") == "unexpected_label"
    assert cfg.congestion_level_weight("unexpected label") == cfg.CONGESTION_UNKNOWN_WEIGHT


def test_project_activity_score(uri_service):
    service: URICalculationService = uri_service
    ref = date(2025, 6, 1)
    assert service.calculate_project_activity_score(_neighbors(), ref) == 100.0

    active = _neighbors(
        _neighbor(
            "ProjectNode",
            status="in_progress",
            planned_start="2025-05-01",
            planned_end="2025-08-01",
        )
    )
    assert service.calculate_project_activity_score(active, ref) < 100.0

    planned_30 = _neighbors(
        _neighbor(
            "ProjectNode",
            status="planned",
            planned_start="2025-06-15",
            planned_end="2025-09-01",
        )
    )
    assert service.calculate_project_activity_score(planned_30, ref) == 100.0 - cfg.PROJECT_PLANNED_30_DAYS_PENALTY

    planned_60 = _neighbors(
        _neighbor(
            "ProjectNode",
            status="planned",
            planned_start="2025-07-15",
            planned_end="2025-10-01",
        )
    )
    assert service.calculate_project_activity_score(planned_60, ref) == 100.0 - cfg.PROJECT_PLANNED_60_DAYS_PENALTY

    completed = _neighbors(
        _neighbor(
            "ProjectNode",
            status="completed",
            planned_start="2025-05-01",
            planned_end="2025-06-01",
        )
    )
    assert service.calculate_project_activity_score(completed, ref) == 100.0

    cancelled = _neighbors(
        _neighbor(
            "ProjectNode",
            status="cancelled",
            planned_start="2025-05-01",
            planned_end="2025-06-01",
        )
    )
    assert service.calculate_project_activity_score(cancelled, ref) == 100.0

    past_planned = _neighbors(
        _neighbor(
            "ProjectNode",
            status="planned",
            planned_start="2024-01-01",
            planned_end="2024-03-01",
        )
    )
    assert service.calculate_project_activity_score(past_planned, ref) == 100.0


def test_facility_criticality_score(uri_service):
    service: URICalculationService = uri_service
    assert service.calculate_facility_criticality_score(_neighbors()) == 100.0

    hospital_near = _neighbors(
        _neighbor("FacilityNode", facility_type="hospital", distance_m=100),
    )
    assert service.calculate_facility_criticality_score(hospital_near) < 100.0

    far = _neighbors(
        _neighbor("FacilityNode", facility_type="hospital", distance_m=600),
    )
    assert service.calculate_facility_criticality_score(far) == 100.0

    unknown = _neighbors(
        _neighbor("FacilityNode", facility_type="clinic", distance_m=100),
    )
    expected = 100.0 - (
        cfg.FACILITY_UNKNOWN_TYPE_PENALTY * (1 - 100 / cfg.FACILITY_PROXIMITY_THRESHOLD_M)
    )
    assert service.calculate_facility_criticality_score(unknown) == expected


def test_road_importance_score(uri_service):
    service: URICalculationService = uri_service
    assert service.calculate_road_importance_score({"road_type": "arterial"}) == float(
        cfg.ROAD_TYPE_SCORES["arterial"]
    )
    assert service.calculate_road_importance_score({"road_type": "local"}) == float(
        cfg.ROAD_TYPE_SCORES["local"]
    )
    assert service.calculate_road_importance_score({"road_type": "mystery"}) == float(
        cfg.ROAD_TYPE_SCORES["unknown"]
    )


def test_finalize_uri_divides_by_100_before_rounding(uri_service):
    service: URICalculationService = uri_service
    breakdown = URISubScoreBreakdown(
        age_score=100.0,
        maintenance_score=100.0,
        complaint_score=100.0,
        traffic_stress_score=100.0,
        project_activity_score=100.0,
        facility_criticality_score=100.0,
        road_importance_score=100.0,
    )
    contributions = service._build_weighted_contributions(breakdown)
    weighted_sum = sum(item.weighted_points for item in contributions)
    assert weighted_sum == 10000.0
    assert service._finalize_uri(weighted_sum) == 100


def test_full_uri_calculation_shape(uri_service):
    service: URICalculationService = uri_service
    result = service.calculate_uri_for_road("R001", reference_date=date(2025, 6, 1))
    assert 0 <= result.final_score <= 100
    assert isinstance(result.final_score, int)
    assert result.band
    assert len(result.weighted_contributions) == 7
    assert result.breakdown.age_score is not None


@pytest.mark.asyncio
async def test_uri_api_endpoints(client):
    road_response = await client.get("/api/uri/road/R001")
    assert road_response.status_code == 200
    payload = road_response.json()
    assert payload["road_id"] == "R001"
    assert "final_score" in payload
    assert "breakdown" in payload

    all_response = await client.get("/api/uri/all")
    assert all_response.status_code == 200
    all_payload = all_response.json()
    assert all_payload["count"] == 12
    assert len(all_payload["results"]) == 12


@pytest.mark.asyncio
async def test_uri_road_not_found(client):
    response = await client.get("/api/uri/road/R404")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_uri_does_not_mutate_graph(client):
    store = GraphStore.instance()
    graph = store.get_active_graph()
    before_nodes = graph.number_of_nodes()
    before_edges = graph.number_of_edges()

    await client.get("/api/uri/road/R001")
    await client.get("/api/uri/all")

    assert store.get_active_graph().number_of_nodes() == before_nodes
    assert store.get_active_graph().number_of_edges() == before_edges


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "path",
    [
        "/health",
        "/api/roads",
        "/api/projects",
        "/api/complaints",
        "/api/facilities",
        "/api/traffic",
        "/api/graph/stats",
        "/api/graph/validate",
    ],
)
async def test_existing_endpoints_still_work(client, path):
    response = await client.get(path)
    assert response.status_code == 200


def test_forbidden_imports_not_present():
    import app.services.uri_calculation_service as uri_module

    source = open(uri_module.__file__, encoding="utf-8").read().lower()
    forbidden = ["sklearn", "ortools", "openai", "langchain", "pagerank", "betweenness"]
    for term in forbidden:
        assert term not in source


def test_uri_exclude_project_id_default_unchanged(uri_service):
    service: URICalculationService = uri_service
    ref = date(2025, 6, 1)
    default_result = service.calculate_uri_for_road("R001", reference_date=ref)
    explicit_none = service.calculate_uri_for_road(
        "R001", reference_date=ref, exclude_project_id=None
    )
    assert default_result.final_score == explicit_none.final_score
    assert (
        default_result.breakdown.project_activity_score
        == explicit_none.breakdown.project_activity_score
    )


def test_uri_exclude_project_id_skips_evaluated_project(uri_service):
    service: URICalculationService = uri_service
    ref = date(2025, 6, 1)
    neighbors = _neighbors(
        _neighbor(
            "ProjectNode",
            project_id="P001",
            status="in_progress",
            planned_start="2025-05-01",
            planned_end="2025-08-01",
        ),
        _neighbor(
            "ProjectNode",
            project_id="P002",
            status="in_progress",
            planned_start="2025-05-01",
            planned_end="2025-08-01",
        ),
    )
    score_all = service.calculate_project_activity_score(neighbors, ref)
    score_exclude = service.calculate_project_activity_score(
        neighbors, ref, exclude_project_id="P001"
    )
    assert score_exclude > score_all
    assert score_all == 100.0 - cfg.PROJECT_ACTIVITY_PENALTY_CAP
    assert score_exclude == 100.0 - cfg.PROJECT_ACTIVE_PENALTY


def test_uri_exclude_changes_activity_score_on_real_road(uri_service):
    # P1-RX (HD-05): P004 is now stored "completed" (its planned window
    # ended before the model reference date), so it no longer contributes
    # an activity penalty. P006 is the project on R002 whose stored status
    # is temporally consistent as "in_progress" at this reference date, so
    # it is used here to demonstrate the exclusion effect instead.
    service: URICalculationService = uri_service
    ref = date(2025, 6, 1)
    baseline = service.calculate_uri_for_road("R002", reference_date=ref)
    excluded = service.calculate_uri_for_road(
        "R002", reference_date=ref, exclude_project_id="P006"
    )
    assert excluded.breakdown.project_activity_score > baseline.breakdown.project_activity_score
    assert baseline.breakdown.project_activity_score == 100.0 - cfg.PROJECT_ACTIVE_PENALTY
    assert excluded.breakdown.project_activity_score == 100.0
