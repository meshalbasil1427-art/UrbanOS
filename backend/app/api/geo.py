"""Geospatial presentation readiness API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.dependencies import get_geo_service
from app.core.exceptions import (
    GeoDistrictNotFoundError,
    GeoFacilityNotFoundError,
    GeoProjectNotFoundError,
    GeoRoadNotFoundError,
)
from app.schemas.geo import (
    DistrictGeoResponse,
    FacilityGeoResponse,
    GeoOverviewResponse,
    ProjectGeoResponse,
    RoadGeoResponse,
)
from app.services.geo_service import GeoService

router = APIRouter(tags=["geo"])


@router.get("/geo/roads", response_model=list[RoadGeoResponse])
async def list_road_geometries(
    service: GeoService = Depends(get_geo_service),
) -> list[RoadGeoResponse]:
    """Return map-ready geometry for all roads."""
    return await service.list_road_geometries()


@router.get("/geo/road/{road_id}", response_model=RoadGeoResponse)
async def get_road_geometry(
    road_id: str,
    service: GeoService = Depends(get_geo_service),
) -> RoadGeoResponse:
    """Return map-ready geometry for one road."""
    try:
        return await service.get_road_geometry(road_id)
    except GeoRoadNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.get("/geo/projects", response_model=list[ProjectGeoResponse])
async def list_project_locations(
    service: GeoService = Depends(get_geo_service),
) -> list[ProjectGeoResponse]:
    """Return map-ready locations for all projects."""
    return await service.list_project_locations()


@router.get("/geo/project/{project_id}", response_model=ProjectGeoResponse)
async def get_project_location(
    project_id: str,
    service: GeoService = Depends(get_geo_service),
) -> ProjectGeoResponse:
    """Return map-ready location for one project."""
    try:
        return await service.get_project_location(project_id)
    except GeoProjectNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.get("/geo/facilities", response_model=list[FacilityGeoResponse])
async def list_facility_locations(
    service: GeoService = Depends(get_geo_service),
) -> list[FacilityGeoResponse]:
    """Return map-ready locations for all facilities."""
    return await service.list_facility_locations()


@router.get("/geo/facility/{facility_id}", response_model=FacilityGeoResponse)
async def get_facility_location(
    facility_id: str,
    service: GeoService = Depends(get_geo_service),
) -> FacilityGeoResponse:
    """Return map-ready location for one facility."""
    try:
        return await service.get_facility_location(facility_id)
    except GeoFacilityNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.get("/geo/districts", response_model=list[DistrictGeoResponse])
async def list_district_geometries(
    service: GeoService = Depends(get_geo_service),
) -> list[DistrictGeoResponse]:
    """Return map-ready centroids for all districts."""
    return await service.list_district_geometries()


@router.get("/geo/district/{district_name}", response_model=DistrictGeoResponse)
async def get_district_geometry(
    district_name: str,
    service: GeoService = Depends(get_geo_service),
) -> DistrictGeoResponse:
    """Return map-ready centroid for one district."""
    try:
        return await service.get_district_geometry(district_name)
    except GeoDistrictNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.get("/geo/overview", response_model=GeoOverviewResponse)
async def get_geo_overview(
    service: GeoService = Depends(get_geo_service),
) -> GeoOverviewResponse:
    """Return all map-ready geospatial layers."""
    return await service.get_geo_overview()
