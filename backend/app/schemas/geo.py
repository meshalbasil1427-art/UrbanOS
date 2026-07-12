"""Geospatial API response schemas."""

from datetime import datetime

from pydantic import BaseModel, Field


class GeoMetadata(BaseModel):
    source_type: str
    accuracy_level: str
    geometry_source_note: str


class GeoPoint(BaseModel):
    lat: float
    lng: float


class GeoLineString(BaseModel):
    type: str = "LineString"
    coordinates: list[list[float]] = Field(
        ...,
        description="Coordinate order is [longitude, latitude], GeoJSON-compatible.",
    )


class GeoMultiLineString(BaseModel):
    type: str = "MultiLineString"
    coordinates: list[list[list[float]]] = Field(
        ...,
        description="Coordinate order is [longitude, latitude], GeoJSON-compatible.",
    )


class GeoPolygon(BaseModel):
    type: str = "Polygon"
    coordinates: list[list[list[float]]]


class GeoMultiPolygon(BaseModel):
    type: str = "MultiPolygon"
    coordinates: list[list[list[list[float]]]]


class GeoPointGeometry(BaseModel):
    type: str = "Point"
    coordinates: list[float]


class RoadGeoResponse(BaseModel):
    road_id: str
    road_name: str | None = None
    district: str | None = None
    road_type: str | None = None
    geometry: GeoLineString | GeoMultiLineString
    metadata: GeoMetadata


class ProjectGeoResponse(BaseModel):
    project_id: str
    road_id: str
    project_type: str | None = None
    status: str | None = None
    priority: str | None = None
    location: GeoPoint
    metadata: GeoMetadata


class FacilityGeoResponse(BaseModel):
    facility_id: str
    road_id: str
    facility_name: str | None = None
    facility_type: str | None = None
    location: GeoPoint
    metadata: GeoMetadata


class DistrictGeoResponse(BaseModel):
    district_name: str
    centroid: GeoPoint
    geometry: GeoPointGeometry | GeoPolygon | GeoMultiPolygon | None = None
    metadata: GeoMetadata


class GeoOverviewResponse(BaseModel):
    roads: list[RoadGeoResponse]
    projects: list[ProjectGeoResponse]
    facilities: list[FacilityGeoResponse]
    districts: list[DistrictGeoResponse]
    counts: dict[str, int]
    calculated_at: datetime
