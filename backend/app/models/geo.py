"""Geospatial sidecar dataset domain models."""

from __future__ import annotations

import json
from enum import Enum

from pydantic import BaseModel, Field, field_validator, model_validator


RIYADH_LAT_MIN = 24.0
RIYADH_LAT_MAX = 25.5
RIYADH_LNG_MIN = 46.0
RIYADH_LNG_MAX = 47.5


class GeoSourceType(str, Enum):
    prototype_mock = "prototype_mock"
    official_gis = "official_gis"
    open_data = "open_data"
    openstreetmap = "openstreetmap"
    derived_prototype = "derived_prototype"


class GeoAccuracyLevel(str, Enum):
    approximate = "approximate"
    verified = "verified"
    official = "official"
    source_aligned = "source_aligned"


def _validate_point_lat_lng(lat: float, lng: float) -> None:
    if not (RIYADH_LAT_MIN <= lat <= RIYADH_LAT_MAX):
        raise ValueError(f"Latitude {lat} is outside the plausible Riyadh envelope.")
    if not (RIYADH_LNG_MIN <= lng <= RIYADH_LNG_MAX):
        raise ValueError(f"Longitude {lng} is outside the plausible Riyadh envelope.")


def _validate_position_pair(pair: object, index: int) -> list[float]:
    if not isinstance(pair, list) or len(pair) != 2:
        raise ValueError(f"Coordinate pair at index {index} must be [lng, lat].")
    lng, lat = pair
    if not isinstance(lng, (int, float)) or not isinstance(lat, (int, float)):
        raise ValueError(f"Coordinate pair at index {index} must contain numeric values.")
    lng_f, lat_f = float(lng), float(lat)
    _validate_point_lat_lng(lat_f, lng_f)
    return [lng_f, lat_f]


def _validate_linestring_coordinates(coordinates: object) -> list[list[float]]:
    if not isinstance(coordinates, list):
        raise ValueError("LineString coordinates must be a JSON array.")
    if len(coordinates) < 2:
        raise ValueError("LineString coordinates must contain at least two points.")
    return [_validate_position_pair(pair, index) for index, pair in enumerate(coordinates)]


def _validate_multilinestring_coordinates(coordinates: object) -> list[list[list[float]]]:
    if not isinstance(coordinates, list) or not coordinates:
        raise ValueError("MultiLineString coordinates must be a non-empty JSON array.")
    parsed: list[list[list[float]]] = []
    for line_index, line in enumerate(coordinates):
        try:
            parsed.append(_validate_linestring_coordinates(line))
        except ValueError as exc:
            raise ValueError(f"MultiLineString line {line_index}: {exc}") from exc
    return parsed


def _validate_ring(ring: object, ring_index: int) -> list[list[float]]:
    if not isinstance(ring, list) or len(ring) < 4:
        raise ValueError(f"Polygon ring {ring_index} must contain at least four positions.")
    parsed = [_validate_position_pair(pair, index) for index, pair in enumerate(ring)]
    if parsed[0] != parsed[-1]:
        raise ValueError(f"Polygon ring {ring_index} must be closed.")
    return parsed


def _validate_polygon_coordinates(coordinates: object) -> list[list[list[float]]]:
    if not isinstance(coordinates, list) or not coordinates:
        raise ValueError("Polygon coordinates must be a non-empty array of rings.")
    return [_validate_ring(ring, index) for index, ring in enumerate(coordinates)]


def _validate_multipolygon_coordinates(
    coordinates: object,
) -> list[list[list[list[float]]]]:
    if not isinstance(coordinates, list) or not coordinates:
        raise ValueError("MultiPolygon coordinates must be a non-empty array of polygons.")
    parsed: list[list[list[list[float]]]] = []
    for poly_index, poly in enumerate(coordinates):
        try:
            parsed.append(_validate_polygon_coordinates(poly))
        except ValueError as exc:
            raise ValueError(f"MultiPolygon polygon {poly_index}: {exc}") from exc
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
        if value not in {"LineString", "MultiLineString"}:
            raise ValueError("Road geometry_type must be LineString or MultiLineString.")
        return value

    @model_validator(mode="after")
    def validate_coordinates_for_type(self) -> RoadGeometry:
        parsed = json.loads(self.coordinates_json)
        if self.geometry_type == "LineString":
            _validate_linestring_coordinates(parsed)
        else:
            _validate_multilinestring_coordinates(parsed)
        return self

    @property
    def coordinates(self) -> list:
        parsed = json.loads(self.coordinates_json)
        if self.geometry_type == "LineString":
            return _validate_linestring_coordinates(parsed)
        return _validate_multilinestring_coordinates(parsed)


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
    geometry_type: str = "Point"
    coordinates_json: str = ""

    def model_post_init(self, __context) -> None:
        _validate_point_lat_lng(self.centroid_lat, self.centroid_lng)

    @field_validator("geometry_type")
    @classmethod
    def validate_geometry_type(cls, value: str) -> str:
        if value not in {"Point", "Polygon", "MultiPolygon"}:
            raise ValueError(
                "District geometry_type must be Point, Polygon, or MultiPolygon."
            )
        return value

    @model_validator(mode="after")
    def validate_optional_geometry(self) -> DistrictGeometry:
        if not self.coordinates_json:
            if self.geometry_type != "Point":
                raise ValueError("Non-point district geometry requires coordinates_json.")
            return self
        parsed = json.loads(self.coordinates_json)
        if self.geometry_type == "Point":
            if not isinstance(parsed, list) or len(parsed) != 2:
                raise ValueError("Point coordinates must be [lng, lat].")
            lng, lat = float(parsed[0]), float(parsed[1])
            _validate_point_lat_lng(lat, lng)
        elif self.geometry_type == "Polygon":
            _validate_polygon_coordinates(parsed)
        else:
            _validate_multipolygon_coordinates(parsed)
        return self

    @property
    def coordinates(self):
        if not self.coordinates_json:
            return [self.centroid_lng, self.centroid_lat]
        return json.loads(self.coordinates_json)
