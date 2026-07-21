"""Urban Coordination Opportunity Index engine tests."""

import csv
from datetime import date, datetime
from pathlib import Path
from unittest.mock import MagicMock, patch

import networkx as nx
import pytest

from app.core import uoi_config as cfg
from app.core.dependencies import get_uoi_calculation_service
from app.graph.exceptions import UOIPairGatedOutError, UOISelfPairError
from app.graph.store import GraphStore
from app.schemas.uii import UIISubScoreBreakdown, UIIResult
from app.schemas.uri import URIResult, URISubScoreBreakdown
from app.schemas.uoi import UOISubScoreBreakdown
from app.services.uoi_calculation_service import UOICalculationService

PROJECTS_CSV = (
    Path(__file__).resolve().parents[2] / "backend" / "app" / "data" / "projects.csv"
)


@pytest.fixture
def uoi_service():
    return get_uoi_calculation_service()


@pytest.fixture
def graph_snapshot():
    return GraphStore.instance().get_active_graph()


def _uri_result(road_id: str, score: int) -> URIResult:
    return URIResult(
        road_id=road_id,
        road_node_id=f"road:{road_id}",
        final_score=score,
        band="Fair",
        breakdown=URISubScoreBreakdown(
            age_score=score,
            maintenance_score=score,
            complaint_score=score,
            traffic_stress_score=score,
            project_activity_score=score,
            facility_criticality_score=score,
            road_importance_score=score,
        ),
        weighted_contributions=[],
        calculated_at=datetime.now(),
    )


def _uii_result(project_id: str, score: int) -> UIIResult:
    return UIIResult(
        project_id=project_id,
        project_node_id=f"project:{project_id}",
        affected_road_ids=["R001"],
        final_score=score,
        band="High",
        breakdown=UIISubScoreBreakdown(
            road_criticality_score=score,
            direct_traffic_pressure_score=score,
            adjacent_traffic_pressure_score=score,
            facility_exposure_score=score,
            duration_severity_score=score,
            project_type_severity_score=score,
            complaint_sensitivity_score=score,
            district_concentration_score=score,
        ),
        weighted_contributions=[],
        calculated_at=datetime.now(),
    )


def test_uoi_weights_sum_to_100():
    assert sum(cfg.UOI_WEIGHTS.values()) == 100


@pytest.mark.parametrize(
    ("score", "expected_band"),
    [
        (24, "Low"),
        (25, "Moderate"),
        (49, "Moderate"),
        (50, "High"),
        (69, "High"),
        (70, "Strong"),
        (84, "Strong"),
        (85, "Critical"),
    ],
)
def test_uoi_band_boundaries(uoi_service, score, expected_band):
    assert uoi_service._get_band(score) == expected_band


def test_spatial_same_road(uoi_service, graph_snapshot):
    score = uoi_service._calculate_spatial_proximity_score(
        ["R001"], ["R001"], graph_snapshot
    )
    assert score == cfg.SPATIAL_SAME_ROAD_SCORE


def test_spatial_one_hop_adjacent(uoi_service, graph_snapshot):
    score = uoi_service._calculate_spatial_proximity_score(
        ["R001"], ["R002"], graph_snapshot
    )
    assert score == cfg.SPATIAL_ADJACENT_ROAD_SCORE


def test_spatial_two_hop_or_unrelated(uoi_service, graph_snapshot):
    score = uoi_service._calculate_spatial_proximity_score(
        ["R001"], ["R003"], graph_snapshot
    )
    assert score == cfg.SPATIAL_NO_RELATION_SCORE


def test_temporal_overlap(uoi_service):
    attrs_a = {"planned_start": "2025-01-01", "planned_end": "2025-06-01"}
    attrs_b = {"planned_start": "2025-03-01", "planned_end": "2025-09-01"}
    score = uoi_service._calculate_temporal_proximity_score(attrs_a, attrs_b)
    assert score == 100.0


def test_temporal_gap_at_cap(uoi_service):
    attrs_a = {"planned_start": "2025-01-01", "planned_end": "2025-01-31"}
    attrs_b = {"planned_start": "2025-03-17", "planned_end": "2025-04-30"}
    score = uoi_service._calculate_temporal_proximity_score(attrs_a, attrs_b)
    assert score == 0.0


def test_temporal_gap_beyond_cap(uoi_service):
    attrs_a = {"planned_start": "2025-01-01", "planned_end": "2025-01-31"}
    attrs_b = {"planned_start": "2025-04-01", "planned_end": "2025-05-01"}
    score = uoi_service._calculate_temporal_proximity_score(attrs_a, attrs_b)
    assert score == 0.0


def test_temporal_near_gap_decays_linearly(uoi_service):
    attrs_a = {"planned_start": "2025-01-01", "planned_end": "2025-01-31"}
    attrs_b = {"planned_start": "2025-03-01", "planned_end": "2025-04-30"}
    score = uoi_service._calculate_temporal_proximity_score(attrs_a, attrs_b)
    expected = 100.0 * (1.0 - (29 / cfg.TEMPORAL_NEAR_TIME_CAP_DAYS))
    assert score == pytest.approx(expected)


def test_temporal_never_negative(uoi_service):
    attrs_a = {"planned_start": "2025-01-01", "planned_end": "2025-01-31"}
    attrs_b = {"planned_start": "2025-12-01", "planned_end": "2025-12-31"}
    score = uoi_service._calculate_temporal_proximity_score(attrs_a, attrs_b)
    assert score >= 0.0


def test_shared_district_same(uoi_service):
    assert uoi_service._calculate_shared_district_score({"Al Narjis"}, {"Al Narjis"}) == 100.0


def test_shared_district_different(uoi_service):
    assert uoi_service._calculate_shared_district_score({"Al Narjis"}, {"Al Aqiq"}) == 0.0


def test_combined_disruption_uses_average(uoi_service, graph_snapshot):
    service: UOICalculationService = uoi_service
    mock_uii = MagicMock()
    mock_uii.calculate_uii_for_project.side_effect = [
        _uii_result("P001", 80),
        _uii_result("P002", 60),
    ]
    service._uii_service = mock_uii

    score = service._calculate_combined_disruption_score(
        "P001", "P002", date(2025, 6, 1), graph_snapshot
    )
    assert score == 70.0
    assert score != 80.0
    assert score != 60.0


def test_fragility_overlap_uses_uri_exclusion(uoi_service, graph_snapshot):
    service: UOICalculationService = uoi_service
    context_a = service._build_project_context("P001", graph_snapshot)
    context_b = service._build_project_context("P002", graph_snapshot)

    mock_uri = MagicMock()
    mock_uri.calculate_uri_for_road.side_effect = [
        _uri_result("R001", 70),
        _uri_result("R001", 50),
    ]
    service._uri_service = mock_uri

    score = service._calculate_fragility_overlap_score(
        context_a, context_b, date(2025, 6, 1), graph_snapshot
    )
    assert score == pytest.approx(40.0)

    calls = mock_uri.calculate_uri_for_road.call_args_list
    assert calls[0].kwargs["exclude_project_id"] == "P001"
    assert calls[1].kwargs["exclude_project_id"] == "P002"
    assert calls[0].kwargs["graph_snapshot"] is graph_snapshot
    assert calls[1].kwargs["graph_snapshot"] is graph_snapshot


def test_shared_facility_accumulates_and_caps(uoi_service):
    calc = uoi_service._calculate_shared_facility_exposure_score
    assert calc(set(), set()) == 0.0
    assert calc({"F001"}, {"F001"}) == 20.0
    assert calc({"F001", "F002"}, {"F001", "F002"}) == 40.0
    assert calc({"F001", "F002", "F003"}, {"F001", "F002", "F003"}) == 60.0
    assert calc(
        {"F001", "F002", "F003", "F004"},
        {"F001", "F002", "F003", "F004"},
    ) == 60.0


def test_project_type_same_tier(uoi_service):
    attrs_a = {"project_type": "road_resurfacing"}
    attrs_b = {"project_type": "intersection_improvement"}
    score = uoi_service._calculate_project_type_compatibility_score(attrs_a, attrs_b)
    assert score == cfg.TYPE_COMPAT_SAME_TIER


def test_project_type_adjacent_tier(uoi_service):
    attrs_a = {"project_type": "road_resurfacing"}
    attrs_b = {"project_type": "fiber_installation"}
    score = uoi_service._calculate_project_type_compatibility_score(attrs_a, attrs_b)
    assert score == cfg.TYPE_COMPAT_ADJACENT_TIER


def test_project_type_distant_tier(uoi_service):
    attrs_a = {"project_type": "pavement_marking"}
    attrs_b = {"project_type": "pipeline_replacement"}
    score = uoi_service._calculate_project_type_compatibility_score(attrs_a, attrs_b)
    assert score == cfg.TYPE_COMPAT_DISTANT_TIER


def test_project_type_unknown_fallback(uoi_service):
    attrs_a = {"project_type": "unknown_future_project_type"}
    attrs_b = {"project_type": "road_resurfacing"}
    score = uoi_service._calculate_project_type_compatibility_score(attrs_a, attrs_b)
    assert score == cfg.TYPE_COMPAT_UNKNOWN


def test_main_line_repair_maps_to_utility_tier(uoi_service):
    attrs_a = {"project_type": "main_line_repair"}
    attrs_b = {"project_type": "cable_upgrade"}
    score = uoi_service._calculate_project_type_compatibility_score(attrs_a, attrs_b)
    assert score == cfg.TYPE_COMPAT_SAME_TIER


def _dataset_project_types() -> set[str]:
    with PROJECTS_CSV.open(encoding="utf-8", newline="") as handle:
        return {row["project_type"].strip().lower() for row in csv.DictReader(handle)}


def test_all_dataset_project_types_map_to_non_unknown_uoi_tier(uoi_service):
    for project_type in sorted(_dataset_project_types()):
        tier = uoi_service._project_type_tier(project_type)
        assert project_type in cfg.PROJECT_TYPE_TIERS, (
            f"{project_type} is not explicitly mapped in PROJECT_TYPE_TIERS"
        )
        assert tier is not None, f"{project_type} resolved to UNKNOWN UOI tier"


def test_candidate_gating_skips_scoring_and_nested_calls(uoi_service, graph_snapshot):
    service: UOICalculationService = uoi_service
    mock_uii = MagicMock()
    mock_uri = MagicMock()
    service._uii_service = mock_uii
    service._uri_service = mock_uri

    context_a = service._build_project_context("P018", graph_snapshot)
    context_b = service._build_project_context("P029", graph_snapshot)
    assert not service._passes_candidate_gate(context_a, context_b, graph_snapshot)

    with pytest.raises(UOIPairGatedOutError):
        service.calculate_uoi_pair(
            "P018", "P029", reference_date=date(2025, 6, 1), graph_snapshot=graph_snapshot
        )

    mock_uii.assert_not_called()
    mock_uri.assert_not_called()


def test_direct_self_pair_is_rejected_before_nested_scoring(uoi_service):
    service: UOICalculationService = uoi_service
    service._uii_service = MagicMock()
    service._uri_service = MagicMock()

    with pytest.raises(UOISelfPairError, match="cannot be evaluated.*itself"):
        service.calculate_uoi_pair("P001", "P001", reference_date=date(2025, 6, 1))

    service._uii_service.assert_not_called()
    service._uri_service.assert_not_called()


@pytest.mark.asyncio
async def test_candidate_results_exclude_target_project(uoi_service, client):
    result = uoi_service.get_candidates_for_project(
        "P001", top_n=50, reference_date=date(2025, 6, 1)
    )
    assert all(
        pair.project_id_a != pair.project_id_b
        and "P001" in {pair.project_id_a, pair.project_id_b}
        for pair in result.candidates
    )


@pytest.mark.asyncio
async def test_calculate_uoi_all_increments_pairs_gated_out(uoi_service, client):
    result = uoi_service.calculate_uoi_all(reference_date=date(2025, 6, 1))
    assert result.pairs_evaluated > 0
    assert result.pairs_gated_out > 0
    assert result.pairs_evaluated == len(result.results) + result.pairs_gated_out
    assert all(pair.project_id_a != pair.project_id_b for pair in result.results)


def test_overlaps_with_not_a_weighted_sub_score(uoi_service, graph_snapshot):
    result = uoi_service.calculate_uoi_pair(
        "P001", "P002", reference_date=date(2025, 6, 1), graph_snapshot=graph_snapshot
    )
    components = {item.component for item in result.weighted_contributions}
    assert components == set(cfg.UOI_WEIGHTS.keys())
    assert "overlaps_with" not in components
    assert "OVERLAPS_WITH" not in components


def test_forbidden_language_in_explanation_notes(uoi_service):
    result = uoi_service.calculate_uoi_all(reference_date=date(2025, 6, 1))
    combined = " ".join(
        note for pair in result.results for note in pair.explanation_notes
    ).lower()
    for term in cfg.FORBIDDEN_EXPLANATION_TERMS:
        assert term not in combined


def test_calculate_uoi_all_captures_one_graph_snapshot(uoi_service):
    service: UOICalculationService = uoi_service
    store = GraphStore.instance()
    graph_a = store.get_active_graph()
    graph_b = nx.MultiDiGraph()
    graph_b.graph["batch_marker"] = "B"

    get_active_calls = 0

    def tracked_get_active_graph():
        nonlocal get_active_calls
        get_active_calls += 1
        if get_active_calls == 1:
            return graph_a
        return graph_b

    uii_snapshots: list[int] = []
    uri_snapshots: list[int] = []
    original_uii = service._uii_service.calculate_uii_for_project
    original_uri = service._uri_service.calculate_uri_for_road

    def tracked_uii(*args, **kwargs):
        snapshot = kwargs.get("graph_snapshot")
        if snapshot is not None:
            uii_snapshots.append(id(snapshot))
        return original_uii(*args, **kwargs)

    def tracked_uri(*args, **kwargs):
        snapshot = kwargs.get("graph_snapshot")
        if snapshot is not None:
            uri_snapshots.append(id(snapshot))
        return original_uri(*args, **kwargs)

    with patch.object(store, "get_active_graph", side_effect=tracked_get_active_graph):
        with patch.object(service._uii_service, "calculate_uii_for_project", side_effect=tracked_uii):
            with patch.object(
                service._uri_service, "calculate_uri_for_road", side_effect=tracked_uri
            ):
                result = service.calculate_uoi_all(reference_date=date(2025, 6, 1))

    assert result.pairs_evaluated > 0
    assert get_active_calls == 1
    if uii_snapshots:
        assert all(snapshot_id == id(graph_a) for snapshot_id in uii_snapshots)
    if uri_snapshots:
        assert all(snapshot_id == id(graph_a) for snapshot_id in uri_snapshots)


@pytest.mark.asyncio
async def test_uoi_does_not_mutate_graph(client):
    store = GraphStore.instance()
    graph = store.get_active_graph()
    before_nodes = graph.number_of_nodes()
    before_edges = graph.number_of_edges()

    response = await client.get("/api/uoi/all")
    assert response.status_code == 200

    assert store.get_active_graph().number_of_nodes() == before_nodes
    assert store.get_active_graph().number_of_edges() == before_edges


def test_no_clustering_service_methods():
    import app.services.uoi_calculation_service as uoi_module

    source = open(uoi_module.__file__, encoding="utf-8").read().lower()
    forbidden_methods = [
        "cluster",
        "recommend",
        "union_find",
        "union-find",
        "community_detection",
    ]
    for term in forbidden_methods:
        assert term not in source


def test_no_clustering_router_endpoints():
    import app.api.uoi as uoi_api

    source = open(uoi_api.__file__, encoding="utf-8").read().lower()
    for path in ["/clusters", "/recommend", "/plan", "/schedule"]:
        assert path not in source


@pytest.mark.asyncio
async def test_uoi_api_endpoints(client):
    pair_response = await client.get("/api/uoi/pair", params={"project_a": "P001", "project_b": "P002"})
    assert pair_response.status_code == 200
    pair_payload = pair_response.json()
    assert pair_payload["project_id_a"] == "P001"
    assert pair_payload["project_id_b"] == "P002"
    assert "final_score" in pair_payload
    assert "breakdown" in pair_payload
    assert len(pair_payload["weighted_contributions"]) == 7

    candidates_response = await client.get("/api/uoi/project/P001/candidates", params={"top_n": 3})
    assert candidates_response.status_code == 200
    candidates_payload = candidates_response.json()
    assert candidates_payload["project_id"] == "P001"
    assert candidates_payload["count"] <= 3
    assert len(candidates_payload["candidates"]) == candidates_payload["count"]

    all_response = await client.get("/api/uoi/all")
    assert all_response.status_code == 200
    all_payload = all_response.json()
    assert all_payload["pairs_evaluated"] > 0
    assert "pairs_gated_out" in all_payload


@pytest.mark.asyncio
async def test_uoi_unknown_project_returns_404(client):
    response = await client.get("/api/uoi/project/P404/candidates")
    assert response.status_code == 404

    pair_response = await client.get(
        "/api/uoi/pair", params={"project_a": "P404", "project_b": "P001"}
    )
    assert pair_response.status_code == 404


@pytest.mark.asyncio
async def test_uoi_self_pair_returns_422(client):
    response = await client.get(
        "/api/uoi/pair", params={"project_a": "P001", "project_b": "P001"}
    )
    assert response.status_code == 422
    assert "cannot be evaluated" in response.json()["detail"]


@pytest.mark.asyncio
async def test_gated_pair_returns_422(client):
    response = await client.get(
        "/api/uoi/pair", params={"project_a": "P018", "project_b": "P029"}
    )
    assert response.status_code == 422


def test_uoi_all_uses_run_in_threadpool():
    import app.api.uoi as uoi_api

    source = open(uoi_api.__file__, encoding="utf-8").read()
    assert "run_in_threadpool" in source
    assert '"/uoi/all"' in source


def test_forbidden_feature_grep():
    import app.services.uoi_calculation_service as uoi_module
    import app.api.uoi as uoi_api

    combined = (
        open(uoi_module.__file__, encoding="utf-8").read()
        + open(uoi_api.__file__, encoding="utf-8").read()
    ).lower()
    forbidden = [
        "sklearn",
        "ortools",
        "openai",
        "langchain",
        "community",
        "union_find",
        "union-find",
    ]
    for term in forbidden:
        assert term not in combined


def test_full_uoi_pair_shape(uoi_service, graph_snapshot):
    result = uoi_service.calculate_uoi_pair(
        "P001", "P002", reference_date=date(2025, 6, 1), graph_snapshot=graph_snapshot
    )
    assert 0 <= result.final_score <= 100
    assert isinstance(result.final_score, int)
    assert result.band
    assert len(result.weighted_contributions) == 7
    assert isinstance(result.breakdown, UOISubScoreBreakdown)
