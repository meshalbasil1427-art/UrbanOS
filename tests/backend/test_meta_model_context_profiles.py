"""Model-context truth across both data profiles (P0 demo truth)."""

import json
import os
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]


def _model_context_for_profile(profile: str) -> dict:
    code = """
import json
from fastapi.testclient import TestClient
from app.main import app
with TestClient(app) as client:
    print(json.dumps(client.get('/api/meta/model-context').json()))
"""
    environment = {**os.environ, "PYTHONPATH": "backend", "RASED_DATA_PROFILE": profile}
    result = subprocess.run(
        [sys.executable, "-c", code],
        cwd=REPO_ROOT,
        env=environment,
        capture_output=True,
        text=True,
        check=False,
    )
    assert result.returncode == 0, result.stderr
    return json.loads(result.stdout.strip())


def test_model_context_reports_baseline_profile_and_real_counts():
    payload = _model_context_for_profile("baseline")
    assert payload["data_profile"] == "baseline"
    assert payload["is_live"] is False
    assert payload["dataset_counts"] == {
        "roads": 12,
        "projects": 30,
        "facilities": 20,
        "districts": 8,
    }


def test_model_context_reports_extended_demo_profile_and_real_counts():
    payload = _model_context_for_profile("extended_demo")
    assert payload["data_profile"] == "extended_demo"
    assert payload["is_live"] is False
    assert payload["dataset_counts"] == {
        "roads": 20,
        "projects": 55,
        "facilities": 36,
        "districts": 12,
    }


def test_baseline_lacks_extended_only_cases():
    code = """
from fastapi.testclient import TestClient
from app.main import app
with TestClient(app) as client:
    r013 = client.get('/api/uri/road/R013')
    p031 = client.get('/api/uii/project/P031')
    print(r013.status_code, p031.status_code)
"""
    environment = {**os.environ, "PYTHONPATH": "backend", "RASED_DATA_PROFILE": "baseline"}
    result = subprocess.run(
        [sys.executable, "-c", code],
        cwd=REPO_ROOT,
        env=environment,
        capture_output=True,
        text=True,
        check=False,
    )
    assert result.returncode == 0, result.stderr
    assert result.stdout.strip() == "404 404"


def test_extended_demo_has_extended_only_cases_with_expected_scores():
    code = """
from fastapi.testclient import TestClient
from app.main import app
with TestClient(app) as client:
    r003 = client.get('/api/uri/road/R003').json()
    r013 = client.get('/api/uri/road/R013').json()
    p007 = client.get('/api/uii/project/P007').json()
    p008 = client.get('/api/uii/project/P008').json()
    p031 = client.get('/api/uii/project/P031').json()
    pair_p007_p008 = client.get('/api/uoi/pair', params={'project_a': 'P007', 'project_b': 'P008'}).json()
    pair_p031_p039 = client.get('/api/uoi/pair', params={'project_a': 'P031', 'project_b': 'P039'}).json()
    print(
        r003['final_score'], r013['final_score'],
        p007['final_score'], p008['final_score'], p031['final_score'],
        pair_p007_p008['final_score'], pair_p031_p039['final_score'],
    )
"""
    environment = {**os.environ, "PYTHONPATH": "backend", "RASED_DATA_PROFILE": "extended_demo"}
    result = subprocess.run(
        [sys.executable, "-c", code],
        cwd=REPO_ROOT,
        env=environment,
        capture_output=True,
        text=True,
        check=False,
    )
    assert result.returncode == 0, result.stderr
    assert result.stdout.strip() == "53 44 44 42 70 75 85"
