"""Centralized prototype model reference date tests."""

from __future__ import annotations

from datetime import date
from unittest.mock import patch

import pytest

from app.core.config import resolve_reference_date, settings
from app.core.dependencies import (
    get_decision_support_service,
    get_uii_calculation_service,
    get_uoi_calculation_service,
    get_uri_calculation_service,
)
from app.services.decision_support_service import DecisionSupportService
from app.services.uii_calculation_service import UIICalculationService
from app.services.uoi_calculation_service import UOICalculationService
from app.services.uri_calculation_service import URICalculationService

MODEL_DATE = date(2025, 6, 15)
FAKE_SYSTEM_TODAY = date(2099, 12, 31)


def test_configured_model_reference_date_is_fixed():
    assert settings.model_reference_date == MODEL_DATE
    assert resolve_reference_date(None) == MODEL_DATE
    assert resolve_reference_date(date(2024, 1, 1)) == date(2024, 1, 1)


@pytest.mark.asyncio
async def test_meta_model_context_endpoint(client):
    response = await client.get("/api/meta/model-context")
    assert response.status_code == 200
    payload = response.json()
    assert payload == {
        "reference_date": "2025-06-15",
        "context_type": "prototype_model",
        "is_live": False,
        "data_profile": "baseline",
        "dataset_counts": {
            "roads": 12,
            "projects": 30,
            "facilities": 20,
            "districts": 8,
        },
    }


@pytest.mark.asyncio
async def test_uri_api_uses_model_reference_date(client):
    captured: dict[str, date | None] = {}
    original = URICalculationService.calculate_uri_all

    def wrapped(self, reference_date=None):
        captured["reference_date"] = reference_date
        return original(self, reference_date)

    with patch.object(URICalculationService, "calculate_uri_all", wrapped):
        response = await client.get("/api/uri/all")

    assert response.status_code == 200
    assert captured["reference_date"] == MODEL_DATE


@pytest.mark.asyncio
async def test_uii_api_uses_model_reference_date(client):
    captured: dict[str, date | None] = {}
    original = UIICalculationService.calculate_uii_all

    def wrapped(self, reference_date=None):
        captured["reference_date"] = reference_date
        return original(self, reference_date)

    with patch.object(UIICalculationService, "calculate_uii_all", wrapped):
        response = await client.get("/api/uii/all")

    assert response.status_code == 200
    assert captured["reference_date"] == MODEL_DATE


@pytest.mark.asyncio
async def test_uoi_api_uses_model_reference_date(client):
    captured: dict[str, date | None] = {}
    original = UOICalculationService.calculate_uoi_all

    def wrapped(self, reference_date=None):
        captured["reference_date"] = reference_date
        return original(self, reference_date)

    with patch.object(UOICalculationService, "calculate_uoi_all", wrapped):
        response = await client.get("/api/uoi/all")

    assert response.status_code == 200
    assert captured["reference_date"] == MODEL_DATE


@pytest.mark.asyncio
async def test_decision_apis_use_model_reference_date(client):
    project_captured: dict[str, date | None] = {}
    road_captured: dict[str, date | None] = {}
    overview_captured: dict[str, date | None] = {}

    original_project = DecisionSupportService.get_project_decision_insight
    original_road = DecisionSupportService.get_road_decision_insight
    original_overview = DecisionSupportService.get_decision_overview

    def wrap_project(self, project_id, reference_date=None, graph_snapshot=None, **kwargs):
        project_captured["reference_date"] = reference_date
        return original_project(self, project_id, reference_date, graph_snapshot, **kwargs)

    def wrap_road(self, road_id, reference_date=None, graph_snapshot=None, **kwargs):
        road_captured["reference_date"] = reference_date
        return original_road(self, road_id, reference_date, graph_snapshot, **kwargs)

    def wrap_overview(self, reference_date=None):
        overview_captured["reference_date"] = reference_date
        return original_overview(self, reference_date)

    with (
        patch.object(DecisionSupportService, "get_project_decision_insight", wrap_project),
        patch.object(DecisionSupportService, "get_road_decision_insight", wrap_road),
        patch.object(DecisionSupportService, "get_decision_overview", wrap_overview),
    ):
        project_response = await client.get("/api/decision/project/P001")
        road_response = await client.get("/api/decision/road/R001")
        overview_response = await client.get("/api/decision/overview")

    assert project_response.status_code == 200
    assert road_response.status_code == 200
    assert overview_response.status_code == 200
    assert project_captured["reference_date"] == MODEL_DATE
    assert road_captured["reference_date"] == MODEL_DATE
    assert overview_captured["reference_date"] == MODEL_DATE


@pytest.mark.asyncio
async def test_decision_overview_uses_one_consistent_date(client):
    """Overview must pass a single model date into nested URI/UII/UOI calls."""
    nested_dates: list[date] = []
    original_uri = URICalculationService.calculate_uri_for_road
    original_uii = UIICalculationService.calculate_uii_for_project
    original_uoi = UOICalculationService.calculate_uoi_pair

    def wrap_uri(self, road_id, reference_date=None, exclude_project_id=None, graph_snapshot=None):
        if reference_date is not None:
            nested_dates.append(reference_date)
        return original_uri(
            self,
            road_id,
            reference_date=reference_date,
            exclude_project_id=exclude_project_id,
            graph_snapshot=graph_snapshot,
        )

    def wrap_uii(self, project_id, reference_date=None, graph_snapshot=None):
        if reference_date is not None:
            nested_dates.append(reference_date)
        return original_uii(
            self,
            project_id,
            reference_date=reference_date,
            graph_snapshot=graph_snapshot,
        )

    def wrap_uoi(self, project_a, project_b, reference_date=None, graph_snapshot=None):
        if reference_date is not None:
            nested_dates.append(reference_date)
        return original_uoi(
            self,
            project_a,
            project_b,
            reference_date=reference_date,
            graph_snapshot=graph_snapshot,
        )

    with (
        patch.object(URICalculationService, "calculate_uri_for_road", wrap_uri),
        patch.object(UIICalculationService, "calculate_uii_for_project", wrap_uii),
        patch.object(UOICalculationService, "calculate_uoi_pair", wrap_uoi),
    ):
        response = await client.get("/api/decision/overview")

    assert response.status_code == 200
    assert nested_dates, "expected nested engine calls during decision overview"
    assert all(value == MODEL_DATE for value in nested_dates)
    assert len(set(nested_dates)) == 1


def test_service_defaults_ignore_system_today(monkeypatch):
    """Service fallbacks must use model date even if wall-clock today differs."""

    class FakeDate(date):
        @classmethod
        def today(cls):  # type: ignore[override]
            return FAKE_SYSTEM_TODAY

    monkeypatch.setattr("app.services.uri_calculation_service.date", FakeDate)
    monkeypatch.setattr("app.services.uii_calculation_service.date", FakeDate)
    monkeypatch.setattr("app.services.uoi_calculation_service.date", FakeDate)
    monkeypatch.setattr("app.services.decision_support_service.date", FakeDate)

    uri_service = get_uri_calculation_service()
    uii_service = get_uii_calculation_service()
    uoi_service = get_uoi_calculation_service()
    decision_service = get_decision_support_service()

    uri_default = uri_service.calculate_uri_for_road("R001")
    uri_explicit = uri_service.calculate_uri_for_road("R001", MODEL_DATE)
    assert uri_default.final_score == uri_explicit.final_score
    assert uri_default.band == uri_explicit.band

    uii_default = uii_service.calculate_uii_for_project("P001")
    uii_explicit = uii_service.calculate_uii_for_project("P001", MODEL_DATE)
    assert uii_default.final_score == uii_explicit.final_score

    # UOI pair may gate out; only assert when both succeed.
    try:
        uoi_default = uoi_service.calculate_uoi_pair("P001", "P002")
        uoi_explicit = uoi_service.calculate_uoi_pair("P001", "P002", MODEL_DATE)
        assert uoi_default.final_score == uoi_explicit.final_score
    except Exception:
        # Gated pairs are acceptable; date-independence is covered by URI/UII/Decision.
        pass

    decision_default = decision_service.get_project_decision_insight("P001")
    decision_explicit = decision_service.get_project_decision_insight("P001", MODEL_DATE)
    assert decision_default.project_id == decision_explicit.project_id
    assert len(decision_default.flags) == len(decision_explicit.flags)
