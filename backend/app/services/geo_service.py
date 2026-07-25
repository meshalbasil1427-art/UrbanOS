"""Geospatial presentation readiness service."""

from __future__ import annotations

from datetime import datetime

from app.core.exceptions import (
    GeoDistrictNotFoundError,
    GeoFacilityNotFoundError,
    GeoProjectNotFoundError,
    GeoRoadNotFoundError,
)
from app.models.facility import Facility
from app.models.geo import (
    DistrictGeometry,
    FacilityLocation,
    ProjectLocation,
    RoadGeometry,
)
from app.models.project import Project
from app.models.road import Road
from app.repositories.district_geometry_repository import DistrictGeometryRepository
from app.repositories.facility_location_repository import FacilityLocationRepository
from app.repositories.project_location_repository import ProjectLocationRepository
from app.repositories.road_geometry_repository import RoadGeometryRepository
from app.schemas.geo import (
    DistrictGeoResponse,
    FacilityGeoResponse,
    GeoLineString,
    GeoMetadata,
    GeoMultiLineString,
    GeoMultiPolygon,
    GeoOverviewResponse,
    GeoPoint,
    GeoPointGeometry,
    GeoPolygon,
    ProjectGeoResponse,
    RoadGeoResponse,
)
from app.services.facility_service import FacilityService
from app.services.project_service import ProjectService
from app.services.road_service import RoadService


class GeoService:
    """Read-only geospatial access for map presentation readiness."""

    def __init__(
        self,
        road_geometry_repository: RoadGeometryRepository,
        project_location_repository: ProjectLocationRepository,
        facility_location_repository: FacilityLocationRepository,
        district_geometry_repository: DistrictGeometryRepository,
        road_service: RoadService,
        project_service: ProjectService,
        facility_service: FacilityService,
    ) -> None:
        self._road_geometry_repository = road_geometry_repository
        self._project_location_repository = project_location_repository
        self._facility_location_repository = facility_location_repository
        self._district_geometry_repository = district_geometry_repository
        self._road_service = road_service
        self._project_service = project_service
        self._facility_service = facility_service

    async def list_road_geometries(self) -> list[RoadGeoResponse]:
        roads = await self._road_lookup()
        records = await self._road_geometry_repository.get_all()
        return sorted(
            [self._road_response(record, roads.get(record.road_id)) for record in records],
            key=lambda item: item.road_id,
        )

    async def get_road_geometry(self, road_id: str) -> RoadGeoResponse:
        record = await self._road_geometry_repository.get_by_id(road_id)
        if record is None:
            raise GeoRoadNotFoundError(
                f"Road geometry for '{road_id}' was not found in geospatial datasets."
            )
        roads = await self._road_lookup()
        return self._road_response(record, roads.get(road_id))

    async def list_project_locations(self) -> list[ProjectGeoResponse]:
        projects = await self._project_lookup()
        records = await self._project_location_repository.get_all()
        return sorted(
            [
                self._project_response(record, projects.get(record.project_id))
                for record in records
            ],
            key=lambda item: item.project_id,
        )

    async def get_project_location(self, project_id: str) -> ProjectGeoResponse:
        record = await self._project_location_repository.get_by_id(project_id)
        if record is None:
            raise GeoProjectNotFoundError(
                f"Project location for '{project_id}' was not found in geospatial datasets."
            )
        projects = await self._project_lookup()
        return self._project_response(record, projects.get(project_id))

    async def list_facility_locations(self) -> list[FacilityGeoResponse]:
        facilities = await self._facility_lookup()
        records = await self._facility_location_repository.get_all()
        return sorted(
            [
                self._facility_response(record, facilities.get(record.facility_id))
                for record in records
            ],
            key=lambda item: item.facility_id,
        )

    async def get_facility_location(self, facility_id: str) -> FacilityGeoResponse:
        record = await self._facility_location_repository.get_by_id(facility_id)
        if record is None:
            raise GeoFacilityNotFoundError(
                f"Facility location for '{facility_id}' was not found in geospatial datasets."
            )
        facilities = await self._facility_lookup()
        return self._facility_response(record, facilities.get(facility_id))

    async def list_district_geometries(self) -> list[DistrictGeoResponse]:
        records = await self._district_geometry_repository.get_all()
        return sorted(
            [self._district_response(record) for record in records],
            key=lambda item: item.district_name,
        )

    async def get_district_geometry(self, district_name: str) -> DistrictGeoResponse:
        record = await self._district_geometry_repository.get_by_id(district_name)
        if record is None:
            raise GeoDistrictNotFoundError(
                f"District geometry for '{district_name}' was not found in geospatial datasets."
            )
        return self._district_response(record)

    async def get_geo_overview(self) -> GeoOverviewResponse:
        roads = await self.list_road_geometries()
        projects = await self.list_project_locations()
        facilities = await self.list_facility_locations()
        districts = await self.list_district_geometries()
        return GeoOverviewResponse(
            roads=roads,
            projects=projects,
            facilities=facilities,
            districts=districts,
            counts={
                "roads": len(roads),
                "projects": len(projects),
                "facilities": len(facilities),
                "districts": len(districts),
            },
            calculated_at=datetime.now(),
        )

    async def get_dataset_counts(self) -> dict[str, int]:
        """Return record counts straight from the repositories currently loaded."""
        roads = await self._road_geometry_repository.get_all()
        projects = await self._project_location_repository.get_all()
        facilities = await self._facility_location_repository.get_all()
        districts = await self._district_geometry_repository.get_all()
        return {
            "roads": len(roads),
            "projects": len(projects),
            "facilities": len(facilities),
            "districts": len(districts),
        }

    async def _road_lookup(self) -> dict[str, Road]:
        return {road.road_id: road for road in await self._road_service.list_all()}

    async def _project_lookup(self) -> dict[str, Project]:
        return {project.project_id: project for project in await self._project_service.list_all()}

    async def _facility_lookup(self) -> dict[str, Facility]:
        return {
            facility.facility_id: facility
            for facility in await self._facility_service.list_all()
        }

    @staticmethod
    def _metadata(record) -> GeoMetadata:
        return GeoMetadata(
            source_type=record.source_type.value,
            accuracy_level=record.accuracy_level.value,
            geometry_source_note=record.geometry_source_note,
        )

    def _road_response(
        self, record: RoadGeometry, road: Road | None
    ) -> RoadGeoResponse:
        if record.geometry_type == "MultiLineString":
            geometry = GeoMultiLineString(coordinates=record.coordinates)
        else:
            geometry = GeoLineString(coordinates=record.coordinates)
        return RoadGeoResponse(
            road_id=record.road_id,
            road_name=road.road_name if road else None,
            district=road.district if road else None,
            road_type=road.road_type if road else None,
            geometry=geometry,
            metadata=self._metadata(record),
        )

    def _project_response(
        self, record: ProjectLocation, project: Project | None
    ) -> ProjectGeoResponse:
        return ProjectGeoResponse(
            project_id=record.project_id,
            road_id=record.road_id,
            project_type=project.project_type if project else None,
            status=project.status if project else None,
            priority=project.priority if project else None,
            location=GeoPoint(lat=record.lat, lng=record.lng),
            metadata=self._metadata(record),
        )

    def _facility_response(
        self, record: FacilityLocation, facility: Facility | None
    ) -> FacilityGeoResponse:
        return FacilityGeoResponse(
            facility_id=record.facility_id,
            road_id=record.road_id,
            facility_name=facility.facility_name if facility else None,
            facility_type=facility.facility_type if facility else None,
            location=GeoPoint(lat=record.lat, lng=record.lng),
            metadata=self._metadata(record),
        )

    @staticmethod
    def _district_response(record: DistrictGeometry) -> DistrictGeoResponse:
        geometry = None
        if record.geometry_type == "Polygon" and record.coordinates_json:
            geometry = GeoPolygon(coordinates=record.coordinates)
        elif record.geometry_type == "MultiPolygon" and record.coordinates_json:
            geometry = GeoMultiPolygon(coordinates=record.coordinates)
        elif record.geometry_type == "Point":
            geometry = GeoPointGeometry(
                coordinates=[record.centroid_lng, record.centroid_lat]
            )
        return DistrictGeoResponse(
            district_name=record.district_name,
            centroid=GeoPoint(lat=record.centroid_lat, lng=record.centroid_lng),
            geometry=geometry,
            metadata=GeoMetadata(
                source_type=record.source_type.value,
                accuracy_level=record.accuracy_level.value,
                geometry_source_note=record.geometry_source_note,
            ),
        )
