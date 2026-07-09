"""Geospatial sidecar dataset domain models."""

from __future__ import annotations

import json
from enum import Enum

from pydantic import BaseModel, Field, field_validator


RIYADH_LAT_MIN = 24.0
RIYADH_LAT_MAX = 25.5
RIYADH_LNG_MIN = 46.0
RIYADH_LNG_MAX = 47.5


class GeoSourceType(str, Enum):
    prototype_mock = "prototype_mock"
    official_gis = "official_gis"
    open_data = "open_data"


class GeoAccuracyLevel(str, Enum):
    approximate = "approximate"
    verified = "verified"
    official = "official"


def _validate_point_lat_lng(lat: float, lng: float) -> None:
    if not (RIYADH_LAT_MIN <= lat <= RIYADH_LAT_MAX):
        raise ValueError(f"Latitude {lat} is outside the plausible Riyadh envelope.")
    if not (RIYADH_LNG_MIN <= lng <= RIYADH_LNG_MAX):
        raise ValueError(f"Longitude {lng} is outside the plausible Riyadh envelope.")


def _validate_linestring_coordinates(coordinates: object) -> list[list[float]]:
    if not isinstance(coordinates, list):
        raise ValueError("LineString coordinates must be a JSON array.")
    if len(coordinates) < 2:
        raise ValueError("LineString coordinates must contain at least two points.")
    parsed: list[list[float]] = []
    for index, pair in enumerate(coordinates):
        if not isinstance(pair, list) or len(pair) != 2:
            raise ValueError(f"Coordinate pair at index {index} must be [lng, lat].")
        lng, lat = pair
        if not isinstance(lng, (int, float)) or not isinstance(lat, (int, float)):
            raise ValueError(f"Coordinate pair at index {index} must contain numeric values.")
        lng_f, lat_f = float(lng), float(lat)
        _validate_point_lat_lng(lat_f, lng_f)
        parsed.append([lng_f, lat_f])
    return parsed


class RoadGeometry(BaseModel):
    road_id: str
    geometry_type: str
    coordinates_json: str
    source_type: GeoSourceType
    accuracy_level: GeoAccuracyLevel
    geometry_source_note: str

    @field_validator("geometry_type")
    @classmethod
    def validate_geometry_type(cls, value: str) -> str:
        if value != "LineString":
            raise ValueError("Road geometry_type must be LineString.")
        return value

    @field_validator("coordinates_json")
    @classmethod
    def validate_coordinates_json(cls, value: str) -> str:
        parsed = json.loads(value)
        _validate_linestring_coordinates(parsed)
        return value

    @property
    def coordinates(self) -> list[list[float]]:
        return _validate_linestring_coordinates(json.loads(self.coordinates_json))


class ProjectLocation(BaseModel):
    project_id: str
    road_id: str
    lat: float
    lng: float
    source_type: GeoSourceType
    accuracy_level: GeoAccuracyLevel
    geometry_source_note: str

    def model_post_init(self, __context) -> None:
        _validate_point_lat_lng(self.lat, self.lng)


class FacilityLocation(BaseModel):
    facility_id: str
    road_id: str
    lat: float
    lng: float
    source_type: GeoSourceType
    accuracy_level: GeoAccuracyLevel
    geometry_source_note: str

    def model_post_init(self, __context) -> None:
        _validate_point_lat_lng(self.lat, self.lng)


class DistrictGeometry(BaseModel):
    district_name: str
    centroid_lat: float
    centroid_lng: float
    source_type: GeoSourceType
    accuracy_level: GeoAccuracyLevel
    geometry_source_note: str

    def model_post_init(self, __context) -> None:
        _validate_point_lat_lng(self.centroid_lat, self.centroid_lng)
