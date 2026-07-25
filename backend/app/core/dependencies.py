"""FastAPI dependency injection providers."""

from functools import lru_cache

from app.graph.store import GraphStore
from app.repositories.complaint_repository import ComplaintRepository
from app.repositories.facility_repository import FacilityRepository
from app.repositories.project_repository import ProjectRepository
from app.repositories.road_adjacency_repository import RoadAdjacencyRepository
from app.repositories.road_repository import RoadRepository
from app.repositories.traffic_repository import TrafficRepository
from app.services.complaint_service import ComplaintService
from app.services.data_integrity import DataIntegrityService
from app.services.facility_service import FacilityService
from app.services.graph_construction import GraphConstructionService
from app.services.graph_query import GraphQueryService
from app.services.graph_registry import GraphRegistryService
from app.services.graph_validation import GraphValidationService
from app.services.project_service import ProjectService
from app.services.road_adjacency_service import RoadAdjacencyService
from app.services.road_service import RoadService
from app.services.traffic_service import TrafficService
from app.services.uri_calculation_service import URICalculationService
from app.services.uii_calculation_service import UIICalculationService
from app.services.uoi_calculation_service import UOICalculationService
from app.services.decision_support_service import DecisionSupportService
from app.repositories.district_geometry_repository import DistrictGeometryRepository
from app.repositories.facility_location_repository import FacilityLocationRepository
from app.repositories.project_location_repository import ProjectLocationRepository
from app.repositories.road_geometry_repository import RoadGeometryRepository
from app.services.geo_service import GeoService


@lru_cache
def get_road_repository() -> RoadRepository:
    """Return a singleton RoadRepository instance."""
    return RoadRepository()


@lru_cache
def get_project_repository() -> ProjectRepository:
    """Return a singleton ProjectRepository instance."""
    return ProjectRepository()


@lru_cache
def get_complaint_repository() -> ComplaintRepository:
    """Return a singleton ComplaintRepository instance."""
    return ComplaintRepository()


@lru_cache
def get_facility_repository() -> FacilityRepository:
    """Return a singleton FacilityRepository instance."""
    return FacilityRepository()


@lru_cache
def get_traffic_repository() -> TrafficRepository:
    """Return a singleton TrafficRepository instance."""
    return TrafficRepository()


@lru_cache
def get_road_adjacency_repository() -> RoadAdjacencyRepository:
    """Return a singleton RoadAdjacencyRepository instance."""
    return RoadAdjacencyRepository()


def get_road_service() -> RoadService:
    """Return a RoadService wired to the road repository."""
    return RoadService(get_road_repository())


def get_project_service() -> ProjectService:
    """Return a ProjectService wired to the project repository."""
    return ProjectService(get_project_repository())


def get_complaint_service() -> ComplaintService:
    """Return a ComplaintService wired to the complaint repository."""
    return ComplaintService(get_complaint_repository())


def get_facility_service() -> FacilityService:
    """Return a FacilityService wired to the facility repository."""
    return FacilityService(get_facility_repository())


def get_traffic_service() -> TrafficService:
    """Return a TrafficService wired to the traffic repository."""
    return TrafficService(get_traffic_repository())


def get_road_adjacency_service() -> RoadAdjacencyService:
    """Return a RoadAdjacencyService wired to the adjacency repository."""
    return RoadAdjacencyService(get_road_adjacency_repository())


def get_data_integrity_service() -> DataIntegrityService:
    """Return a DataIntegrityService instance."""
    return DataIntegrityService()


def get_graph_store() -> GraphStore:
    """Return the singleton graph store."""
    return GraphStore.instance()


def get_graph_construction_service() -> GraphConstructionService:
    """Return a graph construction service."""
    return GraphConstructionService(
        road_service=get_road_service(),
        project_service=get_project_service(),
        complaint_service=get_complaint_service(),
        facility_service=get_facility_service(),
        traffic_service=get_traffic_service(),
        road_adjacency_service=get_road_adjacency_service(),
    )


def get_graph_validation_service() -> GraphValidationService:
    """Return a graph validation service."""
    return GraphValidationService()


def get_graph_registry_service() -> GraphRegistryService:
    """Return a graph registry service."""
    return GraphRegistryService(
        construction_service=get_graph_construction_service(),
        validation_service=get_graph_validation_service(),
        graph_store=get_graph_store(),
    )


def get_graph_query_service() -> GraphQueryService:
    """Return a graph query service."""
    return GraphQueryService(get_graph_store())


def get_uri_calculation_service() -> URICalculationService:
    """Return a URI calculation service."""
    return URICalculationService(
        graph_query_service=get_graph_query_service(),
        graph_store=get_graph_store(),
    )


def get_uii_calculation_service() -> UIICalculationService:
    """Return a UII calculation service."""
    return UIICalculationService(
        graph_query_service=get_graph_query_service(),
        uri_calculation_service=get_uri_calculation_service(),
        graph_store=get_graph_store(),
    )


@lru_cache
def get_uoi_calculation_service() -> UOICalculationService:
    """Return a UOI calculation service."""
    return UOICalculationService(
        graph_query_service=get_graph_query_service(),
        uii_calculation_service=get_uii_calculation_service(),
        uri_calculation_service=get_uri_calculation_service(),
        graph_store=get_graph_store(),
    )


@lru_cache
def get_decision_support_service() -> DecisionSupportService:
    """Return a singleton municipal decision support service.

    Singleton (like UOICalculationService above) so its decision-overview
    response cache actually persists across requests instead of being
    rebuilt fresh — and discarded — every call.
    """
    return DecisionSupportService(
        graph_query_service=get_graph_query_service(),
        uri_calculation_service=get_uri_calculation_service(),
        uii_calculation_service=get_uii_calculation_service(),
        uoi_calculation_service=get_uoi_calculation_service(),
        graph_store=get_graph_store(),
    )


@lru_cache
def get_road_geometry_repository() -> RoadGeometryRepository:
    """Return a road geometry repository."""
    return RoadGeometryRepository()


@lru_cache
def get_project_location_repository() -> ProjectLocationRepository:
    """Return a project location repository."""
    return ProjectLocationRepository()


@lru_cache
def get_facility_location_repository() -> FacilityLocationRepository:
    """Return a facility location repository."""
    return FacilityLocationRepository()


@lru_cache
def get_district_geometry_repository() -> DistrictGeometryRepository:
    """Return a district geometry repository."""
    return DistrictGeometryRepository()


def get_geo_service() -> GeoService:
    """Return a geospatial presentation service."""
    return GeoService(
        road_geometry_repository=get_road_geometry_repository(),
        project_location_repository=get_project_location_repository(),
        facility_location_repository=get_facility_location_repository(),
        district_geometry_repository=get_district_geometry_repository(),
        road_service=get_road_service(),
        project_service=get_project_service(),
        facility_service=get_facility_service(),
    )
