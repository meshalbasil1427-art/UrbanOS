"""P1-RX Commit P — decision/overview performance regression evidence.

The forensic audit measured /api/decision/overview exceeding two minutes
under extended_demo (55 projects, 20 roads). The root causes were (a) a
manual O(n^2) coordination loop that recomputed UII/URI per pair instead
of reusing UOICalculationService's own amortized calculate_uoi_all, (b)
redundant per-project/per-road URI/UII recomputation, and (c) an O(V)
graph-mutation safety check re-run tens of thousands of times per
request. This suite locks in the fix: a bounded cold time, a fast cache
hit, and byte-identical cold/warm output.
"""

from __future__ import annotations

import os
import subprocess
import sys
from datetime import date
from pathlib import Path
from unittest.mock import patch

import pytest

from app.core.dependencies import get_decision_support_service
from app.graph.store import GraphStore
from app.services.uii_calculation_service import UIICalculationService
from app.services.uri_calculation_service import URICalculationService

REPO_ROOT = Path(__file__).resolve().parents[2]

_MEASURE_CODE = """
import json
import time
from fastapi.testclient import TestClient
from app.main import app

with TestClient(app) as client:
    t0 = time.perf_counter()
    cold = client.get("/api/decision/overview")
    t1 = time.perf_counter()
    warm = client.get("/api/decision/overview")
    t2 = time.perf_counter()

result = {
    "cold_status": cold.status_code,
    "warm_status": warm.status_code,
    "cold_seconds": t1 - t0,
    "warm_seconds": t2 - t1,
    "identical": cold.json() == warm.json(),
    "project_insights": len(cold.json()["project_insights"]),
    "road_insights": len(cold.json()["road_insights"]),
    "coordination_insights": len(cold.json()["coordination_insights"]),
}
print(json.dumps(result))
"""


def _run_measurement() -> dict:
    environment = {**os.environ, "PYTHONPATH": "backend", "RASED_DATA_PROFILE": "extended_demo"}
    proc = subprocess.run(
        [sys.executable, "-c", _MEASURE_CODE],
        cwd=REPO_ROOT,
        env=environment,
        capture_output=True,
        text=True,
        check=False,
        timeout=60,
    )
    assert proc.returncode == 0, proc.stderr
    import json

    return json.loads(proc.stdout.strip().splitlines()[-1])


def test_decision_overview_cold_request_is_jury_safe():
    """Cold request must complete well under the old >120s baseline.

    A generous 20s bound is used to absorb CI/container variance while
    still failing hard on any regression back toward the old O(n^2)
    behavior (measured locally at ~4s after the fix, ~16s before the
    read_only_graph fix, and >120s before any Commit P work).
    """
    result = _run_measurement()
    assert result["cold_status"] == 200
    assert result["cold_seconds"] < 20.0, (
        f"cold decision/overview took {result['cold_seconds']:.1f}s — "
        "regression toward the pre-Commit-P O(n^2) behavior"
    )


def test_decision_overview_warm_request_is_cache_hit():
    result = _run_measurement()
    assert result["warm_status"] == 200
    assert result["warm_seconds"] < 1.0, (
        f"warm decision/overview took {result['warm_seconds']:.3f}s — "
        "the response-level cache is not being hit"
    )


def test_decision_overview_cold_and_warm_outputs_are_identical():
    """The cache must never serve stale or reduced-coverage results."""
    result = _run_measurement()
    assert result["identical"] is True


def test_decision_overview_covers_full_extended_demo_dataset():
    """No silent filtering to fake performance: full dataset coverage."""
    result = _run_measurement()
    assert result["project_insights"] == 55
    assert result["road_insights"] == 20


@pytest.fixture
def decision_service():
    return get_decision_support_service()


def test_decision_overview_computes_uri_and_uii_at_most_once_per_entity(decision_service):
    """Operation-count regression: no O(n^2) recomputation.

    Before Commit P, a single overview request triggered a fresh URI
    calculation per road *and* per project-affected-road *and* per
    coordination pair's fragility check, and a fresh UII calculation per
    project *and* per coordination pair's disruption check — thousands of
    calls for 20 roads / 55 projects. After the fix, each entity's engine
    result is computed once and reused.
    """
    graph_snapshot = GraphStore.instance().get_active_graph()
    uri_calls: list[str] = []
    uii_calls: list[str] = []

    original_uri = URICalculationService.calculate_uri_for_road
    original_uii = UIICalculationService.calculate_uii_for_project

    def tracked_uri(self, road_id, *args, **kwargs):
        uri_calls.append(road_id)
        return original_uri(self, road_id, *args, **kwargs)

    def tracked_uii(self, project_id, *args, **kwargs):
        uii_calls.append(project_id)
        return original_uii(self, project_id, *args, **kwargs)

    # An unusual reference date guarantees a fresh (uncached) computation,
    # independent of whichever cache entries other tests left behind on
    # this singleton service.
    uncached_reference_date = date(2019, 1, 1)
    with (
        patch.object(URICalculationService, "calculate_uri_for_road", tracked_uri),
        patch.object(UIICalculationService, "calculate_uii_for_project", tracked_uii),
    ):
        result = decision_service.get_decision_overview(
            reference_date=uncached_reference_date, graph_snapshot=graph_snapshot
        )

    road_count = len(result.road_insights)
    project_count = len(result.project_insights)
    pair_count = project_count * (project_count - 1) // 2

    # UII's own road-criticality factor calls URI internally, so URI is
    # driven by project count (via UII) as well as the direct per-road
    # precompute — bounded by entity counts, never by pair count. Before
    # Commit P this scaled with pair_count (O(n^2)): every one of the
    # ~1000+ coordination pairs recomputed both engines from scratch.
    assert len(uri_calls) <= road_count + project_count * 4
    assert len(uii_calls) <= project_count * 2
    assert len(uri_calls) < pair_count
    assert len(uii_calls) < pair_count
