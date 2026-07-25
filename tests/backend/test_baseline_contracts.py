"""Stable business and API invariants for the pre-redesign UrbanOS baseline."""

from collections import Counter

import pytest


@pytest.mark.asyncio
async def test_index_and_decision_baseline_contracts(client):
    # P1-RX (HD-05/HD-06): 13 baseline project statuses were corrected to
    # match the model reference date, and all road surface ages were
    # corrected to match years-since-last-maintenance. Both feed URI/UII/UOI
    # directly, so the band distributions and flag counts below are the
    # legitimate, recalculated values — not preserved from the pre-correction
    # baseline.
    uri_response = await client.get("/api/uri/all")
    uii_response = await client.get("/api/uii/all")
    uoi_response = await client.get("/api/uoi/all")
    decision_response = await client.get("/api/decision/overview")

    assert uri_response.status_code == 200
    assert uii_response.status_code == 200
    assert uoi_response.status_code == 200
    assert decision_response.status_code == 200

    uri = uri_response.json()
    assert set(uri) == {"results", "count", "calculated_at"}
    assert uri["count"] == 12
    assert Counter(item["band"] for item in uri["results"]) == {
        "Poor": 3,
        "Fair": 9,
    }
    assert set(uri["results"][0]) == {
        "road_id",
        "road_node_id",
        "final_score",
        "band",
        "breakdown",
        "weighted_contributions",
        "calculated_at",
        "explanation_notes",
    }

    uii = uii_response.json()
    assert set(uii) == {"results", "count", "calculated_at"}
    assert uii["count"] == 30
    assert Counter(item["band"] for item in uii["results"]) == {
        "Moderate": 17,
        "High": 13,
    }
    assert set(uii["results"][0]) == {
        "project_id",
        "project_node_id",
        "affected_road_ids",
        "final_score",
        "band",
        "breakdown",
        "weighted_contributions",
        "calculated_at",
        "explanation_notes",
    }

    uoi = uoi_response.json()
    assert set(uoi) == {
        "results",
        "pairs_evaluated",
        "pairs_gated_out",
        "calculated_at",
    }
    assert uoi["pairs_evaluated"] == 435
    assert uoi["pairs_gated_out"] == 68
    assert len(uoi["results"]) == 367
    assert Counter(item["band"] for item in uoi["results"]) == {
        "Low": 29,
        "Moderate": 288,
        "High": 38,
        "Strong": 12,
    }
    assert all(item["project_id_a"] != item["project_id_b"] for item in uoi["results"])
    assert set(uoi["results"][0]) == {
        "project_id_a",
        "project_id_b",
        "final_score",
        "band",
        "breakdown",
        "weighted_contributions",
        "calculated_at",
        "explanation_notes",
    }

    decision = decision_response.json()
    assert set(decision) == {
        "project_insights",
        "road_insights",
        "coordination_insights",
        "flag_counts",
        "calculated_at",
    }
    assert len(decision["project_insights"]) == 30
    assert len(decision["road_insights"]) == 12
    assert len(decision["coordination_insights"]) == 12
    assert decision["flag_counts"] == {
        "FragileRoadImpactFlag": 9,
        "TrafficManagementReviewFlag": 0,
        "PublicCommunicationPriorityFlag": 0,
        "CoordinationReviewFlag": 12,
        "MonitoringPriorityFlag": 3,
        "NormalMonitoringFlag": 30,
    }
    assert all(
        item["project_id_a"] != item["project_id_b"]
        for item in decision["coordination_insights"]
    )
    assert set(decision["project_insights"][0]) == {
        "project_id",
        "flags",
        "primary_flag",
        "uii_score",
        "uii_band",
        "affected_roads_summary",
        "explanation_notes",
        "calculated_at",
    }
    assert set(decision["project_insights"][0]["flags"][0]) == {
        "flag_type",
        "triggered",
        "explanation",
        "source_index",
        "source_value",
        "threshold_used",
        "supporting_evidence",
    }


@pytest.mark.asyncio
async def test_geospatial_overview_baseline_contract(client):
    response = await client.get("/api/geo/overview")
    assert response.status_code == 200
    overview = response.json()

    assert set(overview) == {
        "roads",
        "projects",
        "facilities",
        "districts",
        "counts",
        "calculated_at",
    }
    assert overview["counts"] == {
        "roads": 12,
        "projects": 30,
        "facilities": 20,
        "districts": 8,
    }
    assert len(overview["roads"]) == 12
    assert len(overview["projects"]) == 30
    assert len(overview["facilities"]) == 20
    assert len(overview["districts"]) == 8
    assert set(overview["roads"][0]) == {
        "road_id",
        "road_name",
        "district",
        "road_type",
        "geometry",
        "metadata",
    }
    assert set(overview["projects"][0]) == {
        "project_id",
        "road_id",
        "project_type",
        "status",
        "priority",
        "location",
        "metadata",
    }
    assert set(overview["facilities"][0]) == {
        "facility_id",
        "road_id",
        "facility_name",
        "facility_type",
        "location",
        "metadata",
    }
    assert set(overview["districts"][0]) == {
        "district_name",
        "centroid",
        "geometry",
        "metadata",
    }
