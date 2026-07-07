"""Architecture hardening tests for Phase 2.5."""

from unittest.mock import AsyncMock, MagicMock

import pytest

from app.core.dependencies import (
    get_complaint_service,
    get_facility_service,
    get_project_service,
    get_road_service,
    get_traffic_service,
)
from app.main import app
from app.repositories.road_repository import RoadRepository
from app.repositories.traffic_repository import TrafficRepository


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("path", "dependency"),
    [
        ("/api/roads", get_road_service),
        ("/api/projects", get_project_service),
        ("/api/complaints", get_complaint_service),
        ("/api/facilities", get_facility_service),
        ("/api/traffic", get_traffic_service),
    ],
)
async def test_routes_use_service_layer(client, path, dependency):
    mock_service = MagicMock()
    mock_service.list_all = AsyncMock(return_value=[])
    app.dependency_overrides[dependency] = lambda: mock_service

    try:
        response = await client.get(path)
        assert response.status_code == 200
        assert response.json() == []
        mock_service.list_all.assert_awaited_once()
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_road_repository_loads_csv_records():
    repository = RoadRepository()
    roads = await repository.get_all()
    assert len(roads) == 12
    assert roads[0].road_id.startswith("R")


@pytest.mark.asyncio
async def test_traffic_repository_loads_csv_without_get_by_id():
    repository = TrafficRepository()
    records = await repository.get_all()
    assert len(records) == 48
    assert "get_by_id" not in TrafficRepository.__dict__
    by_road = await repository.get_by_road_id(records[0].road_id)
    assert all(record.road_id == records[0].road_id for record in by_road)
