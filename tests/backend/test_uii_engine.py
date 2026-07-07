"""Urban Impact Index engine tests."""

import csv
from datetime import date
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest

from app.core import uii_config as cfg
from app.core.dependencies import get_uii_calculation_service
from app.graph.constants import EDGE_ADJACENT_TO
from app.graph.store import GraphStore
from app.schemas.uii import UIISubScoreBreakdown
from app.schemas.uri import URIResult, URISubScoreBreakdown
from app.services.uii_calculation_service import UIICalculationService

PROJECTS_CSV = (
    Path(__file__).resolve().parents[2] / "backend" / "app" / "data" / "projects.csv"
)

# Values intentionally excluded from required dataset mapping coverage.
# None currently — all mock dataset project_type values are explicitly mapped.
PROJECT_TYPE_DATASET_ALLOWLIST: dict[str, str] = {}


def _neighbor(node_type: str, **attrs):
    payload = {"node_type": node_type, **attrs}
    return SimpleNamespace(node_id="node:test", attributes=payload)


def _neighbors(*items):
    return SimpleNamespace(neighbors=list(items), edges=[])


@pytest.fixture
def uii_service():
    return get_uii_calculation_service()


@pytest.fixture
def graph_snapshot():
    return GraphStore.instance().get_active_graph()


def test_uii_weights_sum_to_100():
    assert sum(cfg.UII_WEIGHTS.values()) == 100


def test_road_criticality_score(uii_service, graph_snapshot):
    service: UIICalculationService = uii_service
    mock_uri = MagicMock()
    mock_uri.calculate_uri_for_road.return_value = URIResult(
        road_id="R001",
        road_node_id="road:R001",
        final_score=80,
        band="Good",
        breakdown=URISubScoreBreakdown(
            age_score=80,
            maintenance_score=80,
            complaint_score=80,
            traffic_stress_score=80,
            project_activity_score=80,
            facility_criticality_score=80,
            road_importance_score=80,
        ),
        weighted_contributions=[],
        calculated_at=date.today(),
    )
    service._uri_service = mock_uri
    score = service._calculate_road_criticality_score(
        ["R001"], "P001", date(2025, 6, 1), graph_snapshot
    )
    assert score == 20.0
    mock_uri.calculate_uri_for_road.assert_called_once_with(
        "R001",
        reference_date=date(2025, 6, 1),
        exclude_project_id="P001",
        graph_snapshot=graph_snapshot,
    )


def test_road_criticality_multi_road_uses_max(uii_service, graph_snapshot):
    service: UIICalculationService = uii_service
    mock_uri = MagicMock()
    mock_uri.calculate_uri_for_road.side_effect = [
        URIResult(
            road_id="R001",
            road_node_id="road:R001",
            final_score=80,
            band="Good",
            breakdown=URISubScoreBreakdown(
                age_score=80,
                maintenance_score=80,
                complaint_score=80,
                traffic_stress_score=80,
                project_activity_score=80,
                facility_criticality_score=80,
                road_importance_score=80,
            ),
            weighted_contributions=[],
            calculated_at=date.today(),
        ),
        URIResult(
            road_id="R002",
            road_node_id="road:R002",
            final_score=60,
            band="Fair",
            breakdown=URISubScoreBreakdown(
                age_score=60,
                maintenance_score=60,
                complaint_score=60,
                traffic_stress_score=60,
                project_activity_score=60,
                facility_criticality_score=60,
                road_importance_score=60,
            ),
            weighted_contributions=[],
            calculated_at=date.today(),
        ),
    ]
    service._uri_service = mock_uri
    score = service._calculate_road_criticality_score(
        ["R001", "R002"], "P001", date(2025, 6, 1), graph_snapshot
    )
    assert score == 40.0


def test_direct_traffic_pressure_score(uii_service, graph_snapshot):
    service: UIICalculationService = uii_service
    low = _neighbors(
        _neighbor("TrafficRecordNode", traffic_volume=500, average_speed=70, congestion_level="low")
    )
    high = _neighbors(
        _neighbor("TrafficRecordNode", traffic_volume=3000, average_speed=20, congestion_level="severe")
    )

    with patch.object(service._graph_query, "get_neighbors", side_effect=[low, high]):
        low_score, _ = service._calculate_direct_traffic_pressure_score(["R001"], graph_snapshot)
        high_score, _ = service._calculate_direct_traffic_pressure_score(["R002"], graph_snapshot)

    assert low_score < high_score

    empty = _neighbors()
    with patch.object(service._graph_query, "get_neighbors", return_value=empty):
        missing_score, notes = service._calculate_direct_traffic_pressure_score(
            ["R001"], graph_snapshot
        )
    assert missing_score == float(cfg.NEUTRAL_SCORE_MISSING_TRAFFIC)
    assert notes


def test_direct_traffic_multi_road_uses_max(uii_service, graph_snapshot):
    service: UIICalculationService = uii_service
    low = _neighbors(
        _neighbor("TrafficRecordNode", traffic_volume=500, average_speed=70, congestion_level="low")
    )
    high = _neighbors(
        _neighbor("TrafficRecordNode", traffic_volume=3000, average_speed=20, congestion_level="severe")
    )
    with patch.object(service._graph_query, "get_neighbors", side_effect=[low, high]):
        score, _ = service._calculate_direct_traffic_pressure_score(
            ["R001", "R002"], graph_snapshot
        )
    assert score > 50.0


def test_adjacent_traffic_pressure_score(uii_service, graph_snapshot):
    service: UIICalculationService = uii_service
    with patch.object(service, "_get_adjacent_road_ids", return_value=[]):
        score, notes = service._calculate_adjacent_traffic_pressure_score(
            ["R001"], graph_snapshot
        )
    assert score == 0.0
    assert any("No adjacent roads" in note for note in notes)

    traffic = _neighbors(
        _neighbor("TrafficRecordNode", traffic_volume=2000, average_speed=40, congestion_level="high")
    )
    with patch.object(service, "_get_adjacent_road_ids", return_value=["R002"]):
        with patch.object(service._graph_query, "get_neighbors", return_value=traffic):
            score, _ = service._calculate_adjacent_traffic_pressure_score(
                ["R001"], graph_snapshot
            )
    assert score > 0.0
    assert score <= 100.0


def test_adjacent_cap_and_decay(uii_service, graph_snapshot):
    service: UIICalculationService = uii_service
    adjacent_ids = [f"R{i:03d}" for i in range(10)]
    with patch.object(service, "_get_adjacent_road_ids", return_value=adjacent_ids[: cfg.MAX_ADJACENT_ROADS_CONSIDERED]):
        with patch.object(service, "_traffic_pressure_for_road", return_value=(100.0, [])):
            score, _ = service._calculate_adjacent_traffic_pressure_score(
                ["R001"], graph_snapshot
            )
    assert score == cfg.ADJACENT_ROAD_DECAY_FACTOR * 100.0


def test_adjacent_traffic_excludes_two_hop_roads(uii_service, graph_snapshot):
    """Road chain A(R001)--B(R002)--C(R003): only B affects adjacent score, not C."""
    service: UIICalculationService = uii_service
    road_b = _neighbor("RoadNode", road_id="R002")

    pressure_calls: list[str] = []

    def pressure_side_effect(road_id: str, _graph_snapshot=None):
        pressure_calls.append(road_id)
        if road_id == "R002":
            return 50.0, []
        if road_id == "R003":
            return 100.0, []
        return 0.0, []

    def get_neighbors_side_effect(
        node_id: str, edge_type: str | None = None, graph_snapshot=None
    ):
        if node_id == "road:R001" and edge_type == EDGE_ADJACENT_TO:
            return _neighbors(road_b)
        return _neighbors()

    with patch.object(service._graph_query, "get_neighbors", side_effect=get_neighbors_side_effect):
        with patch.object(service, "_traffic_pressure_for_road", side_effect=pressure_side_effect):
            score, _ = service._calculate_adjacent_traffic_pressure_score(
                ["R001"], graph_snapshot
            )

    assert "R002" in pressure_calls
    assert "R003" not in pressure_calls
    assert score == 50.0 * cfg.ADJACENT_ROAD_DECAY_FACTOR


def test_facility_exposure_score(uii_service, graph_snapshot):
    service: UIICalculationService = uii_service
    hospital = _neighbors(_neighbor("FacilityNode", facility_type="hospital", distance_m=100))
    far = _neighbors(_neighbor("FacilityNode", facility_type="hospital", distance_m=600))
    unknown = _neighbors(_neighbor("FacilityNode", facility_type="clinic", distance_m=100))
    none_linked = _neighbors()

    with patch.object(service._graph_query, "get_neighbors", return_value=hospital):
        near_score, notes = service._calculate_facility_exposure_score(["R001"], graph_snapshot)
    assert near_score > 0.0
    assert not notes

    with patch.object(service._graph_query, "get_neighbors", return_value=far):
        far_score, _ = service._calculate_facility_exposure_score(["R001"], graph_snapshot)
    assert far_score == 0.0

    with patch.object(service._graph_query, "get_neighbors", return_value=unknown):
        unknown_score, _ = service._calculate_facility_exposure_score(["R001"], graph_snapshot)
    assert unknown_score > 0.0

    with patch.object(service._graph_query, "get_neighbors", return_value=none_linked):
        no_facility_score, no_notes = service._calculate_facility_exposure_score(
            ["R001"], graph_snapshot
        )
    assert no_facility_score == float(cfg.NEUTRAL_SCORE_MISSING_FACILITY_DATA)
    assert not no_notes


def test_facility_exposure_multi_road_sum_capped(uii_service, graph_snapshot):
    service: UIICalculationService = uii_service
    hospital = _neighbors(_neighbor("FacilityNode", facility_type="hospital", distance_m=0))

    with patch.object(service._graph_query, "get_neighbors", return_value=hospital):
        single_score, _ = service._calculate_facility_exposure_score(["R001"], graph_snapshot)
        capped_score, _ = service._calculate_facility_exposure_score(
            ["R001", "R002", "R003", "R004"], graph_snapshot
        )

    assert capped_score == 100.0
    assert capped_score >= single_score


def test_duration_severity_is_project_level(uii_service):
    service: UIICalculationService = uii_service
    short_score, _ = service._calculate_duration_severity_score(
        {"planned_start": "2025-06-01", "planned_end": "2025-06-15"}
    )
    long_score, _ = service._calculate_duration_severity_score(
        {"planned_start": "2025-01-01", "planned_end": "2025-06-29"}
    )
    assert short_score < long_score


def test_project_type_severity_is_project_level(uii_service):
    service: UIICalculationService = uii_service
    minor, _ = service._calculate_project_type_severity_score({"project_type": "pavement_marking"})
    major, _ = service._calculate_project_type_severity_score({"project_type": "road_widening"})
    assert minor < major


def test_district_concentration_is_district_level(uii_service, graph_snapshot):
    service: UIICalculationService = uii_service
    ref = date(2025, 6, 1)
    with patch.object(service, "_get_districts_for_roads", return_value={"North"}):
        with patch.object(service, "_list_project_ids", return_value=["P001", "P002"]):
            with patch.object(
                service,
                "_get_project_attributes",
                return_value={
                    "status": "planned",
                    "planned_start": "2025-05-01",
                    "planned_end": "2025-08-01",
                },
            ):
                with patch.object(service, "_get_affected_road_ids", return_value=["R002"]):
                    score, _ = service._calculate_district_concentration_score(
                        ["R001"], "P001", ref, graph_snapshot
                    )
    assert score > 0.0


def test_district_concentration_excludes_current_and_uses_district_scope(
    uii_service, graph_snapshot
):
    """District-level density: same-district counts, other-district ignores, current excluded."""
    service: UIICalculationService = uii_service
    ref = date(2025, 6, 1)
    relevant_attrs = {
        "status": "planned",
        "planned_start": "2025-05-01",
        "planned_end": "2025-08-01",
    }

    district_by_road = {
        "R001": {"District A"},
        "R002": {"District A"},
        "R003": {"District B"},
    }
    roads_by_project = {
        "project:P001": ["R001"],
        "project:P002": ["R002"],
        "project:P003": ["R003"],
    }

    with patch.object(
        service,
        "_get_districts_for_roads",
        side_effect=lambda road_ids, _graph_snapshot=None: set().union(
            *(district_by_road.get(road_id, set()) for road_id in road_ids)
        ),
    ):
        with patch.object(service, "_list_project_ids", return_value=["P001", "P002", "P003"]):
            with patch.object(
                service,
                "_get_affected_road_ids",
                side_effect=lambda node_id, _graph_snapshot=None: roads_by_project[node_id],
            ):
                with patch.object(service, "_get_project_attributes", return_value=relevant_attrs):
                    score, notes = service._calculate_district_concentration_score(
                        ["R001"], "P001", ref, graph_snapshot
                    )

    # P002 is in District A (counts); P001 excluded as current; P003 is District B (ignored).
    expected = (1 * cfg.DISTRICT_CONCENTRATION_PER_PROJECT_POINTS / cfg.DISTRICT_CONCENTRATION_CAP) * 100.0
    assert score == expected
    assert not any("merge" in note.lower() for note in notes)
    assert not any("reschedule" in note.lower() for note in notes)
    assert not any("coordination" in note.lower() for note in notes)

    with patch.object(
        service,
        "_get_districts_for_roads",
        side_effect=lambda road_ids, _graph_snapshot=None: set().union(
            *(district_by_road.get(road_id, set()) for road_id in road_ids)
        ),
    ):
        with patch.object(service, "_list_project_ids", return_value=["P001"]):
            with patch.object(
                service,
                "_get_affected_road_ids",
                side_effect=lambda node_id, _graph_snapshot=None: roads_by_project[node_id],
            ):
                with patch.object(service, "_get_project_attributes", return_value=relevant_attrs):
                    solo_score, _ = service._calculate_district_concentration_score(
                        ["R001"], "P001", ref, graph_snapshot
                    )
    assert solo_score == 0.0


def test_duration_severity_score(uii_service):
    service: UIICalculationService = uii_service
    assert service._calculate_duration_severity_score({"duration_days": 0})[0] == 0.0

    cap_score, _ = service._calculate_duration_severity_score(
        {"planned_start": "2025-01-01", "planned_end": "2025-06-29"}
    )
    assert cap_score == 100.0

    beyond_score, _ = service._calculate_duration_severity_score(
        {"planned_start": "2024-01-01", "planned_end": "2026-01-01"}
    )
    assert beyond_score == 100.0

    missing_score, notes = service._calculate_duration_severity_score({})
    assert missing_score == float(cfg.NEUTRAL_SCORE_MISSING_DURATION)
    assert notes


def test_project_type_severity_score(uii_service):
    service: UIICalculationService = uii_service
    score, _ = service._calculate_project_type_severity_score({"project_type": "full_closure"})
    assert score == float(cfg.PROJECT_TYPE_SEVERITY["full_closure"])

    case_score, _ = service._calculate_project_type_severity_score({"project_type": "Excavation"})
    assert case_score == float(cfg.PROJECT_TYPE_SEVERITY["excavation"])

    mapped_score, notes = service._calculate_project_type_severity_score(
        {"project_type": "road_resurfacing"}
    )
    assert mapped_score == float(cfg.PROJECT_TYPE_SEVERITY["road_resurfacing"])
    assert not notes


def _dataset_project_types() -> set[str]:
    with PROJECTS_CSV.open(encoding="utf-8", newline="") as handle:
        return {row["project_type"].strip().lower() for row in csv.DictReader(handle)}


def test_all_dataset_project_types_map_to_non_unknown_severity(uii_service):
    service: UIICalculationService = uii_service
    for project_type in sorted(_dataset_project_types()):
        if project_type in PROJECT_TYPE_DATASET_ALLOWLIST:
            continue
        score, notes = service._calculate_project_type_severity_score(
            {"project_type": project_type}
        )
        assert project_type in cfg.PROJECT_TYPE_SEVERITY, (
            f"{project_type} is not explicitly mapped in PROJECT_TYPE_SEVERITY"
        )
        assert not notes, f"{project_type} produced unknown-type explanation notes"


def test_project_type_scores_vary_across_dataset(uii_service):
    service: UIICalculationService = uii_service
    p001_score = service.calculate_uii_for_project("P001", reference_date=date(2025, 6, 1))
    p010_score = service.calculate_uii_for_project("P010", reference_date=date(2025, 6, 1))
    assert (
        p001_score.breakdown.project_type_severity_score
        != p010_score.breakdown.project_type_severity_score
    )
    assert p001_score.breakdown.project_type_severity_score == float(
        cfg.PROJECT_TYPE_SEVERITY["road_resurfacing"]
    )
    assert p010_score.breakdown.project_type_severity_score == float(
        cfg.PROJECT_TYPE_SEVERITY["road_widening"]
    )

    all_results = service.calculate_uii_all(reference_date=date(2025, 6, 1))
    type_scores = {item.breakdown.project_type_severity_score for item in all_results.results}
    assert len(type_scores) > 1


def test_complaint_sensitivity_score(uii_service, graph_snapshot):
    service: UIICalculationService = uii_service
    ref = date(2025, 6, 1)
    valid = _neighbors(
        _neighbor("ComplaintNode", severity="critical", date="2025-01-01"),
        _neighbor("ComplaintNode", severity="high", date="2025-02-01"),
    )
    invalid = _neighbors(_neighbor("ComplaintNode", severity="low", date="bad-date"))

    with patch.object(service._graph_query, "get_neighbors", return_value=valid):
        valid_score, _ = service._calculate_complaint_sensitivity_score(
            ["R001"], ref, graph_snapshot
        )
    assert valid_score > 0.0

    with patch.object(service._graph_query, "get_neighbors", return_value=invalid):
        invalid_score, notes = service._calculate_complaint_sensitivity_score(
            ["R001"], ref, graph_snapshot
        )
    assert invalid_score > 0.0
    assert any("unparseable dates" in note for note in notes)


def test_complaint_sensitivity_multi_road_sum_capped(uii_service, graph_snapshot):
    service: UIICalculationService = uii_service
    ref = date(2025, 6, 1)
    heavy = _neighbors(
        *[
            _neighbor("ComplaintNode", severity="critical", date="2025-01-01")
            for _ in range(10)
        ]
    )

    with patch.object(service._graph_query, "get_neighbors", return_value=heavy):
        single_score, _ = service._calculate_complaint_sensitivity_score(
            ["R001"], ref, graph_snapshot
        )
        capped_score, _ = service._calculate_complaint_sensitivity_score(
            ["R001", "R002"], ref, graph_snapshot
        )

    assert single_score == 100.0
    assert capped_score == 100.0


def test_district_concentration_score(uii_service, graph_snapshot):
    service: UIICalculationService = uii_service
    ref = date(2025, 6, 1)

    with patch.object(service, "_get_districts_for_roads", return_value=set()):
        score, notes = service._calculate_district_concentration_score(
            ["R001"], "P001", ref, graph_snapshot
        )
    assert score == 0.0
    assert any("District could not be determined" in note for note in notes)

    with patch.object(service, "_get_districts_for_roads", return_value={"District A"}):
        with patch.object(service, "_list_project_ids", return_value=["P001", "P002", "P003"]):
            with patch.object(
                service,
                "_get_project_attributes",
                side_effect=[
                    {"status": "in_progress", "planned_start": "2025-01-01", "planned_end": "2025-12-31"},
                    {"status": "planned", "planned_start": "2025-05-01", "planned_end": "2025-08-01"},
                ],
            ):
                with patch.object(service, "_get_affected_road_ids", return_value=["R002"]):
                    score, notes = service._calculate_district_concentration_score(
            ["R001"], "P001", ref, graph_snapshot
        )
    assert score > 0.0
    assert not any("merge" in note.lower() for note in notes)
    assert not any("reschedule" in note.lower() for note in notes)


def test_finalize_uii_divides_by_100_before_rounding(uii_service):
    service: UIICalculationService = uii_service
    breakdown = UIISubScoreBreakdown(
        road_criticality_score=100.0,
        direct_traffic_pressure_score=100.0,
        adjacent_traffic_pressure_score=100.0,
        facility_exposure_score=100.0,
        duration_severity_score=100.0,
        project_type_severity_score=100.0,
        complaint_sensitivity_score=100.0,
        district_concentration_score=100.0,
    )
    contributions = service._build_weighted_contributions(breakdown)
    weighted_sum = sum(item.weighted_points for item in contributions)
    assert weighted_sum == 10000.0
    assert service._finalize_uii(weighted_sum) == 100


@pytest.mark.parametrize(
    ("score", "expected_band"),
    [
        (24, "Low"),
        (25, "Moderate"),
        (49, "Moderate"),
        (50, "High"),
        (69, "High"),
        (70, "Severe"),
        (84, "Severe"),
        (85, "Critical"),
    ],
)
def test_uii_band_boundaries(uii_service, score, expected_band):
    service: UIICalculationService = uii_service
    assert service._classify_band(score) == expected_band


def test_full_uii_calculation_shape(uii_service):
    service: UIICalculationService = uii_service
    result = service.calculate_uii_for_project("P001", reference_date=date(2025, 6, 1))
    assert 0 <= result.final_score <= 100
    assert isinstance(result.final_score, int)
    assert result.band
    assert len(result.weighted_contributions) == 8
    assert result.affected_road_ids


@pytest.mark.asyncio
async def test_uii_api_endpoints(client):
    project_response = await client.get("/api/uii/project/P001")
    assert project_response.status_code == 200
    payload = project_response.json()
    assert payload["project_id"] == "P001"
    assert "final_score" in payload
    assert "breakdown" in payload
    assert "affected_road_ids" in payload

    all_response = await client.get("/api/uii/all")
    assert all_response.status_code == 200
    all_payload = all_response.json()
    assert all_payload["count"] == 30
    assert len(all_payload["results"]) == 30


@pytest.mark.asyncio
async def test_uii_project_not_found(client):
    response = await client.get("/api/uii/project/P404")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_no_road_level_uii_endpoint(client):
    response = await client.get("/api/uii/road/R001")
    assert response.status_code == 404


def test_no_calculate_uii_for_road_method():
    assert not hasattr(UIICalculationService, "calculate_uii_for_road")


@pytest.mark.asyncio
async def test_uii_does_not_mutate_graph(client):
    store = GraphStore.instance()
    graph = store.get_active_graph()
    before_nodes = graph.number_of_nodes()
    before_edges = graph.number_of_edges()

    await client.get("/api/uii/project/P001")
    await client.get("/api/uii/all")

    assert store.get_active_graph().number_of_nodes() == before_nodes
    assert store.get_active_graph().number_of_edges() == before_edges


@pytest.mark.asyncio
async def test_uii_does_not_mutate_uri(client):
    before = await client.get("/api/uri/road/R001")
    assert before.status_code == 200
    before_payload = before.json()

    await client.get("/api/uii/project/P001")

    after = await client.get("/api/uri/road/R001")
    assert after.status_code == 200
    after_payload = after.json()
    before_payload.pop("calculated_at", None)
    after_payload.pop("calculated_at", None)
    assert after_payload == before_payload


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
        "/api/uri/road/R001",
        "/api/uri/all",
    ],
)
async def test_existing_endpoints_still_work(client, path):
    response = await client.get(path)
    assert response.status_code == 200


def test_uii_all_uses_run_in_threadpool():
    import app.api.uii as uii_api

    source = open(uii_api.__file__, encoding="utf-8").read()
    assert "run_in_threadpool" in source
    assert 'get("/uii/all"' in source or '"/uii/all"' in source


def test_forbidden_imports_not_present():
    import app.services.uii_calculation_service as uii_module

    source = open(uii_module.__file__, encoding="utf-8").read().lower()
    forbidden = [
        "sklearn",
        "ortools",
        "openai",
        "langchain",
        "uoi",
        "optimization",
        "merge",
        "reschedule",
        "llm",
    ]
    for term in forbidden:
        assert term not in source
