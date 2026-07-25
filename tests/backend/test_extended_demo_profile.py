import csv
import os
import subprocess
import sys
from pathlib import Path

from app.core.config import Settings


DATA_ROOT = Path(__file__).resolve().parents[2] / "backend" / "app" / "data"
EXTENDED = DATA_ROOT / "profiles" / "extended_demo"


def _rows(directory: Path, filename: str) -> list[dict[str, str]]:
    with (directory / filename).open(encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


def test_baseline_reference_cases_remain_unchanged():
    roads = _rows(DATA_ROOT, "roads.csv")
    projects = _rows(DATA_ROOT, "projects.csv")
    assert len(roads) == 12
    assert len(projects) == 30
    assert {row["road_id"] for row in roads} >= {"R001", "R003"}
    assert {row["project_id"] for row in projects} >= {"P001", "P002", "P007", "P008"}


def test_extended_demo_is_separate_and_referentially_complete():
    roads = _rows(EXTENDED, "roads.csv")
    projects = _rows(EXTENDED, "projects.csv")
    facilities = _rows(EXTENDED, "facilities.csv")
    complaints = _rows(EXTENDED, "complaints.csv")
    districts = _rows(EXTENDED, "district_geometries.csv")
    road_ids = {row["road_id"] for row in roads}
    assert (len(roads), len(projects), len(facilities), len(complaints), len(districts)) == (20, 55, 36, 144, 12)
    assert all(row["road_id"] in road_ids for row in projects + facilities + complaints)
    assert all(24.6 <= float(row["lat"]) <= 25.05 and 46.45 <= float(row["lng"]) <= 46.9 for row in _rows(EXTENDED, "project_locations.csv"))


def test_extended_demo_profile_resolves_without_changing_default():
    assert Settings().RASED_DATA_PROFILE == "baseline"
    selected = Settings(RASED_DATA_PROFILE="extended_demo")
    assert selected.DATA_DIR == EXTENDED


def test_extended_demo_fragile_road_case_uses_existing_rule():
    # P1-RX (HD-05/HD-06/HD-07): after the geography, temporal, and road-age
    # corrections, the highest UII score anywhere in extended_demo is 68 —
    # below the review threshold (70) that both TrafficManagementReviewFlag
    # and PublicCommunicationPriorityFlag require. Neither flag has a live
    # triggering case in the corrected dataset any more; their logic remains
    # covered directly by the synthetic-fixture unit tests in
    # test_decision_support.py. FragileRoadImpactFlag (P002, tied to R002's
    # corrected reliability score) is the elevated flag that does have a
    # live case, so it is used here to keep this an end-to-end check of a
    # real triggering case through the full API stack.
    code = """
from fastapi.testclient import TestClient
from app.main import app
with TestClient(app) as client:
    payload = client.get('/api/decision/project/P002').json()
    assert any(flag['flag_type'] == 'FragileRoadImpactFlag' and flag['triggered'] for flag in payload['flags'])
"""
    environment = {**os.environ, "PYTHONPATH": "backend", "RASED_DATA_PROFILE": "extended_demo"}
    result = subprocess.run(
        [sys.executable, "-c", code],
        cwd=DATA_ROOT.parents[2],
        env=environment,
        capture_output=True,
        text=True,
        check=False,
    )
    assert result.returncode == 0, result.stderr
