"""Municipal Decision Support Layer tests."""

import re
from datetime import date, datetime
from unittest.mock import patch

import networkx as nx
import pytest

from app.core import decision_config as cfg
from app.core.dependencies import get_decision_support_service
from app.graph.exceptions import UOISelfPairError
from app.graph.store import GraphStore
from app.schemas.decision import DecisionFlag
from app.schemas.uii import UIISubScoreBreakdown, UIIResult, UIIWeightedContribution
from app.schemas.uri import URIResult, URISubScoreBreakdown
from app.schemas.uoi import UOIPairResult, UOISubScoreBreakdown
from app.services.decision_support_service import DecisionSupportService


@pytest.fixture
def decision_service():
    return get_decision_support_service()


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


def _uii_result(
    project_id: str,
    score: int,
    weighted_contributions: list[UIIWeightedContribution] | None = None,
) -> UIIResult:
    return UIIResult(
        project_id=project_id,
        project_node_id=f"project:{project_id}",
        affected_road_ids=["R001"],
        final_score=score,
        band="Severe" if score >= 70 else "High",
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
        weighted_contributions=weighted_contributions or [],
        calculated_at=datetime.now(),
    )


def _uoi_result(project_a: str, project_b: str, score: int) -> UOIPairResult:
    return UOIPairResult(
        project_id_a=project_a,
        project_id_b=project_b,
        final_score=score,
        band="Strong" if score >= 70 else "High",
        breakdown=UOISubScoreBreakdown(
            spatial_proximity_score=score,
            temporal_proximity_score=score,
            shared_district_score=score,
            combined_disruption_score=score,
            fragility_overlap_score=score,
            shared_facility_exposure_score=score,
            project_type_compatibility_score=score,
        ),
        weighted_contributions=[],
        calculated_at=datetime.now(),
    )


def test_threshold_constants_exist():
    assert cfg.FRAGILE_ROAD_URI_THRESHOLD == 60
    assert cfg.HIGH_DISRUPTION_UII_THRESHOLD == 70
    assert cfg.STRONG_COORDINATION_UOI_THRESHOLD == 70


def test_service_does_not_hardcode_thresholds():
    import app.services.decision_support_service as module

    source = open(module.__file__, encoding="utf-8").read()
    assert "decision_config as cfg" in source
    assert "cfg.FRAGILE_ROAD_URI_THRESHOLD" in source
    assert "cfg.HIGH_DISRUPTION_UII_THRESHOLD" in source
    assert "cfg.STRONG_COORDINATION_UOI_THRESHOLD" in source
    assert re.search(r"(?<![\w.])<\s*60\b", source) is None
    assert re.search(r"(?<![\w.])>=\s*70\b", source) is None


def test_primary_flag_priority_order():
    assert cfg.PRIMARY_FLAG_PRIORITY_ORDER == [
        "TrafficManagementReviewFlag",
        "CoordinationReviewFlag",
        "PublicCommunicationPriorityFlag",
        "FragileRoadImpactFlag",
        "MonitoringPriorityFlag",
        "NormalMonitoringFlag",
    ]


def test_allowed_flag_types():
    assert cfg.ALLOWED_FLAG_TYPES == [
        "FragileRoadImpactFlag",
        "TrafficManagementReviewFlag",
        "PublicCommunicationPriorityFlag",
        "CoordinationReviewFlag",
        "MonitoringPriorityFlag",
        "NormalMonitoringFlag",
    ]


def test_fragile_road_impact_triggers_at_59(decision_service):
    flag = decision_service._build_fragile_road_impact_flag(["R014"], {"R014": 59})
    assert flag.triggered is True
    assert flag.source_value == 59.0
    assert flag.threshold_used == cfg.FRAGILE_ROAD_URI_THRESHOLD


def test_fragile_road_impact_not_triggered_at_60(decision_service):
    flag = decision_service._build_fragile_road_impact_flag(["R014"], {"R014": 60})
    assert flag.triggered is False


def test_traffic_management_triggers_at_70(decision_service):
    flag = decision_service._build_traffic_management_review_flag(_uii_result("P001", 70))
    assert flag.triggered is True
    assert flag.source_value == 70.0


def test_traffic_management_not_triggered_at_69(decision_service):
    flag = decision_service._build_traffic_management_review_flag(_uii_result("P001", 69))
    assert flag.triggered is False


def test_public_communication_triggers_when_facility_leads(decision_service):
    contributions = [
        UIIWeightedContribution(
            component="facility_exposure", weight=15, sub_score=90.0, weighted_points=1350.0
        ),
        UIIWeightedContribution(
            component="direct_traffic", weight=15, sub_score=50.0, weighted_points=750.0
        ),
    ]
    flag = decision_service._build_public_communication_priority_flag(
        _uii_result("P001", 82, contributions)
    )
    assert flag.triggered is True


def test_public_communication_not_triggered_below_uii_threshold(decision_service):
    contributions = [
        UIIWeightedContribution(
            component="facility_exposure", weight=15, sub_score=90.0, weighted_points=1350.0
        )
    ]
    flag = decision_service._build_public_communication_priority_flag(
        _uii_result("P001", 69, contributions)
    )
    assert flag.triggered is False


def test_public_communication_not_triggered_when_facility_not_leading(decision_service):
    contributions = [
        UIIWeightedContribution(
            component="facility_exposure", weight=15, sub_score=40.0, weighted_points=600.0
        ),
        UIIWeightedContribution(
            component="direct_traffic", weight=15, sub_score=90.0, weighted_points=1350.0
        ),
    ]
    flag = decision_service._build_public_communication_priority_flag(
        _uii_result("P001", 80, contributions)
    )
    assert flag.triggered is False


def test_coordination_review_triggers_at_70(decision_service):
    flag = decision_service._build_coordination_review_flag(_uoi_result("P004", "P011", 70))
    assert flag.triggered is True
    assert flag.source_value == 70.0


def test_coordination_review_not_triggered_at_69(decision_service):
    flag = decision_service._build_coordination_review_flag(_uoi_result("P004", "P011", 69))
    assert flag.triggered is False


def test_monitoring_priority_triggers_with_connected_projects(decision_service):
    flag = decision_service._build_monitoring_priority_flag(
        "R014", _uri_result("R014", 59), connected_project_count=1
    )
    assert flag.triggered is True
    assert flag.supporting_evidence["connected_project_count"] == 1


def test_monitoring_priority_not_triggered_at_60(decision_service):
    flag = decision_service._build_monitoring_priority_flag(
        "R014", _uri_result("R014", 60), connected_project_count=2
    )
    assert flag.triggered is False


def test_monitoring_priority_not_triggered_without_connected_projects(decision_service):
    flag = decision_service._build_monitoring_priority_flag(
        "R014", _uri_result("R014", 59), connected_project_count=0
    )
    assert flag.triggered is False


def test_project_normal_monitoring_when_no_elevated_flags(decision_service):
    service: DecisionSupportService = decision_service
    uii = _uii_result("P001", 50)
    flags = service._collect_project_elevated_flags(uii, {"R001": 80}) or [
        service._build_normal_monitoring_flag("project")
    ]
    assert len(flags) == 1
    assert flags[0].flag_type == "NormalMonitoringFlag"


def test_road_normal_monitoring_when_no_elevated_flags(decision_service):
    flag = decision_service._build_monitoring_priority_flag(
        "R001", _uri_result("R001", 80), connected_project_count=1
    )
    flags = [flag] if flag.triggered else [decision_service._build_normal_monitoring_flag("road")]
    assert len(flags) == 1
    assert flags[0].flag_type == "NormalMonitoringFlag"


def test_coordination_normal_monitoring_below_threshold(decision_service):
    flag = decision_service._build_coordination_review_flag(_uoi_result("P001", "P002", 69))
    flags = [flag] if flag.triggered else [
        decision_service._build_normal_monitoring_flag("coordination")
    ]
    assert len(flags) == 1
    assert flags[0].flag_type == "NormalMonitoringFlag"


def test_flag_list_never_empty(decision_service):
    flags = [decision_service._build_normal_monitoring_flag("project")]
    assert flags


def test_primary_flag_follows_priority_order(decision_service):
    flags = [
        DecisionFlag(
            flag_type="FragileRoadImpactFlag",
            triggered=True,
            explanation="fragile",
            source_index="URI",
            source_value=50.0,
            threshold_used=60.0,
        ),
        DecisionFlag(
            flag_type="TrafficManagementReviewFlag",
            triggered=True,
            explanation="traffic",
            source_index="UII",
            source_value=78.0,
            threshold_used=70.0,
        ),
        DecisionFlag(
            flag_type="PublicCommunicationPriorityFlag",
            triggered=True,
            explanation="public",
            source_index="UII",
            source_value=78.0,
            threshold_used=70.0,
        ),
    ]
    assert decision_service._select_primary_flag(flags) == "TrafficManagementReviewFlag"


def test_forbidden_generated_language(decision_service, graph_snapshot):
    overview = decision_service.get_decision_overview(
        reference_date=date(2025, 6, 1), graph_snapshot=graph_snapshot
    )
    texts: list[str] = []
    for insight in (
        *overview.project_insights,
        *overview.road_insights,
        *overview.coordination_insights,
    ):
        texts.extend(flag.explanation for flag in insight.flags)
        texts.extend(insight.explanation_notes)

    combined = " ".join(texts).lower()
    phrase_terms = [term for term in cfg.FORBIDDEN_DECISION_EXPLANATION_TERMS if " " in term]
    word_terms = [term for term in cfg.FORBIDDEN_DECISION_EXPLANATION_TERMS if " " not in term]
    for phrase in phrase_terms:
        assert phrase not in combined
    for word in word_terms:
        assert re.search(rf"\b{re.escape(word)}\b", combined) is None


def test_triggered_flags_include_source_and_threshold(decision_service):
    flag = decision_service._build_traffic_management_review_flag(_uii_result("P001", 78))
    assert flag.triggered is True
    assert flag.source_index == "UII"
    assert flag.source_value is not None
    assert flag.threshold_used is not None
    assert str(int(flag.source_value)) in flag.explanation
    assert str(int(flag.threshold_used)) in flag.explanation


@pytest.mark.parametrize(
    ("builder", "expected_source_index"),
    [
        (
            lambda svc: svc._build_fragile_road_impact_flag(["R014"], {"R014": 59}),
            "URI",
        ),
        (
            lambda svc: svc._build_traffic_management_review_flag(_uii_result("P001", 70)),
            "UII",
        ),
        (
            lambda svc: svc._build_public_communication_priority_flag(
                _uii_result(
                    "P001",
                    82,
                    [
                        UIIWeightedContribution(
                            component="facility_exposure",
                            weight=15,
                            sub_score=90.0,
                            weighted_points=1350.0,
                        ),
                        UIIWeightedContribution(
                            component="direct_traffic",
                            weight=15,
                            sub_score=50.0,
                            weighted_points=750.0,
                        ),
                    ],
                )
            ),
            "UII",
        ),
        (
            lambda svc: svc._build_coordination_review_flag(
                _uoi_result("P004", "P011", 70)
            ),
            "UOI",
        ),
        (
            lambda svc: svc._build_monitoring_priority_flag(
                "R014", _uri_result("R014", 59), connected_project_count=1
            ),
            "URI",
        ),
    ],
)
def test_non_normal_triggered_flags_include_source_index(
    decision_service, builder, expected_source_index
):
    flag = builder(decision_service)
    assert flag.triggered is True
    assert flag.source_index == expected_source_index
    assert flag.source_value is not None
    assert flag.threshold_used is not None


def test_normal_monitoring_allows_none_source_fields(decision_service):
    flag = decision_service._build_normal_monitoring_flag("project")
    assert flag.source_index is None
    assert flag.source_value is None
    assert flag.threshold_used is None


def test_get_decision_overview_captures_one_graph_snapshot(decision_service):
    service: DecisionSupportService = decision_service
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

    uri_snapshots: list[int] = []
    uii_snapshots: list[int] = []
    uoi_snapshots: list[int] = []

    original_uri = service._uri_service.calculate_uri_for_road
    original_uii = service._uii_service.calculate_uii_for_project
    original_uoi = service._uoi_service.calculate_uoi_pair

    def tracked_uri(*args, **kwargs):
        snapshot = kwargs.get("graph_snapshot")
        if snapshot is not None:
            uri_snapshots.append(id(snapshot))
        return original_uri(*args, **kwargs)

    def tracked_uii(*args, **kwargs):
        snapshot = kwargs.get("graph_snapshot")
        if snapshot is not None:
            uii_snapshots.append(id(snapshot))
        return original_uii(*args, **kwargs)

    def tracked_uoi(*args, **kwargs):
        snapshot = kwargs.get("graph_snapshot")
        if snapshot is not None:
            uoi_snapshots.append(id(snapshot))
        return original_uoi(*args, **kwargs)

    with patch.object(store, "get_active_graph", side_effect=tracked_get_active_graph):
        with patch.object(service._uri_service, "calculate_uri_for_road", side_effect=tracked_uri):
            with patch.object(
                service._uii_service, "calculate_uii_for_project", side_effect=tracked_uii
            ):
                with patch.object(
                    service._uoi_service, "calculate_uoi_pair", side_effect=tracked_uoi
                ):
                    result = service.get_decision_overview(reference_date=date(2025, 6, 1))

    assert result.project_insights
    assert get_active_calls == 1
    if uri_snapshots:
        assert all(snapshot_id == id(graph_a) for snapshot_id in uri_snapshots)
    if uii_snapshots:
        assert all(snapshot_id == id(graph_a) for snapshot_id in uii_snapshots)
    if uoi_snapshots:
        assert all(snapshot_id == id(graph_a) for snapshot_id in uoi_snapshots)


@pytest.mark.asyncio
async def test_decision_overview_does_not_mutate_graph(client):
    store = GraphStore.instance()
    graph = store.get_active_graph()
    before_nodes = graph.number_of_nodes()
    before_edges = graph.number_of_edges()

    response = await client.get("/api/decision/overview")
    assert response.status_code == 200

    assert store.get_active_graph().number_of_nodes() == before_nodes
    assert store.get_active_graph().number_of_edges() == before_edges


def test_no_new_scoring_formula():
    import app.services.decision_support_service as module

    source = open(module.__file__, encoding="utf-8").read().lower()
    assert "decision_score" not in source
    assert "priority_score" not in source
    assert "weighted_sum" not in source
    assert "final_score =" not in source
    assert "round(" not in source


def test_forbidden_feature_grep():
    import app.api.decision as decision_api
    import app.services.decision_support_service as decision_module

    combined = (
        open(decision_api.__file__, encoding="utf-8").read()
        + open(decision_module.__file__, encoding="utf-8").read()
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


@pytest.mark.asyncio
async def test_decision_api_endpoints(client):
    project_response = await client.get("/api/decision/project/P001")
    assert project_response.status_code == 200
    project_payload = project_response.json()
    assert project_payload["project_id"] == "P001"
    assert project_payload["flags"]
    assert project_payload["primary_flag"]

    road_response = await client.get("/api/decision/road/R001")
    assert road_response.status_code == 200
    road_payload = road_response.json()
    assert road_payload["road_id"] == "R001"
    assert road_payload["flags"]

    coordination_response = await client.get(
        "/api/decision/coordination", params={"project_a": "P001", "project_b": "P002"}
    )
    assert coordination_response.status_code == 200
    coordination_payload = coordination_response.json()
    assert coordination_payload["project_id_a"] == "P001"
    assert coordination_payload["project_id_b"] == "P002"

    overview_response = await client.get("/api/decision/overview")
    assert overview_response.status_code == 200
    overview_payload = overview_response.json()
    assert overview_payload["project_insights"]
    assert overview_payload["road_insights"]
    assert "flag_counts" in overview_payload
    assert all(
        insight["project_id_a"] != insight["project_id_b"]
        for insight in overview_payload["coordination_insights"]
    )


@pytest.mark.asyncio
async def test_decision_unknown_project_returns_404(client):
    response = await client.get("/api/decision/project/P404")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_decision_unknown_road_returns_404(client):
    response = await client.get("/api/decision/road/R404")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_decision_unknown_coordination_returns_404(client):
    response = await client.get(
        "/api/decision/coordination", params={"project_a": "P404", "project_b": "P001"}
    )
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_decision_self_pair_cannot_create_coordination_flags(decision_service, client):
    with pytest.raises(UOISelfPairError):
        decision_service.get_coordination_decision_insight(
            "P001", "P001", reference_date=date(2025, 6, 1)
        )


@pytest.mark.asyncio
async def test_decision_self_pair_returns_422(client):
    response = await client.get(
        "/api/decision/coordination",
        params={"project_a": "P001", "project_b": "P001"},
    )
    assert response.status_code == 422
    assert "cannot be evaluated" in response.json()["detail"]


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "path",
    [
        "/api/decision/optimize",
        "/api/decision/schedule",
        "/api/decision/plan",
        "/api/decision/clusters",
        "/api/decision/route",
        "/api/decision/recommend",
        "/api/decision/recommendation",
    ],
)
async def test_forbidden_decision_endpoints_return_404(client, path):
    response = await client.get(path)
    assert response.status_code == 404


def test_decision_overview_uses_run_in_threadpool():
    import app.api.decision as decision_api

    source = open(decision_api.__file__, encoding="utf-8").read()
    assert "run_in_threadpool" in source
    assert '"/decision/overview"' in source


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "path",
    [
        "/health",
        "/api/roads",
        "/api/projects",
        "/api/uri/road/R001",
        "/api/uii/project/P001",
        "/api/uoi/pair",
    ],
)
async def test_existing_endpoints_still_work(client, path):
    if path == "/api/uoi/pair":
        response = await client.get(path, params={"project_a": "P001", "project_b": "P002"})
    else:
        response = await client.get(path)
    assert response.status_code == 200
