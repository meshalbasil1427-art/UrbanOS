import type { LatLngBoundsExpression, LatLngExpression } from 'leaflet'

import type {
  FacilityGeoResponse,
  GeoLineString,
  MapSelection,
  ProjectGeoResponse,
  RoadGeoResponse,
} from '../types/api'

/** GeoJSON [lng, lat] → Leaflet [lat, lng] */
export function geoJsonToLeaflet(coordinate: number[]): LatLngExpression {
  const [lng, lat] = coordinate
  return [lat, lng]
}

/** Convert a GeoJSON LineString to Leaflet polyline positions. */
export function lineStringToLeaflet(geometry: GeoLineString): LatLngExpression[] {
  return geometry.coordinates.map(geoJsonToLeaflet)
}

export function pointToLeaflet(lat: number, lng: number): LatLngExpression {
  return [lat, lng]
}

export const RIYADH_FALLBACK_CENTER: LatLngExpression = [24.7136, 46.6753]

export interface LatLngPoint {
  lat: number
  lng: number
}

function accumulatePointBounds(
  points: LatLngPoint[],
): LatLngBoundsExpression | null {
  let minLat = Infinity
  let maxLat = -Infinity
  let minLng = Infinity
  let maxLng = -Infinity

  for (const point of points) {
    if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) continue
    minLat = Math.min(minLat, point.lat)
    maxLat = Math.max(maxLat, point.lat)
    minLng = Math.min(minLng, point.lng)
    maxLng = Math.max(maxLng, point.lng)
  }

  if (!Number.isFinite(minLat)) {
    return null
  }

  if (minLat === maxLat && minLng === maxLng) {
    return paddedPointBounds(minLat, minLng)
  }

  return [
    [minLat, minLng],
    [maxLat, maxLng],
  ]
}

/**
 * Bounds from approximate point markers only.
 * Do not use synthetic road polylines for map framing.
 */
export function boundsFromPoints(points: LatLngPoint[]): LatLngBoundsExpression | null {
  return accumulatePointBounds(points)
}

/** Bounds around projects + facilities related to a selected road. */
export function boundsFromRoadRelatedPoints(
  projects: ProjectGeoResponse[],
  facilities: FacilityGeoResponse[],
): LatLngBoundsExpression | null {
  const points: LatLngPoint[] = [
    ...projects.map((project) => project.location),
    ...facilities.map((facility) => facility.location),
  ]
  return accumulatePointBounds(points)
}

/**
 * Overview framing from project / facility / district centroids.
 * Intentionally ignores synthetic road LineStrings.
 */
export function boundsFromTrustedMarkers(input: {
  projects: ProjectGeoResponse[]
  facilities: FacilityGeoResponse[]
  districts: { centroid: LatLngPoint }[]
}): LatLngBoundsExpression | null {
  const points: LatLngPoint[] = [
    ...input.projects.map((project) => project.location),
    ...input.facilities.map((facility) => facility.location),
    ...input.districts.map((district) => district.centroid),
  ]
  return accumulatePointBounds(points)
}

/** @deprecated Prefer boundsFromTrustedMarkers — road polylines are not trusted. */
export function boundsFromRoads(roads: RoadGeoResponse[]): LatLngBoundsExpression | null {
  let minLat = Infinity
  let maxLat = -Infinity
  let minLng = Infinity
  let maxLng = -Infinity

  for (const road of roads) {
    for (const coord of road.geometry.coordinates) {
      const [lng, lat] = coord
      minLat = Math.min(minLat, lat)
      maxLat = Math.max(maxLat, lat)
      minLng = Math.min(minLng, lng)
      maxLng = Math.max(maxLng, lng)
    }
  }

  if (!Number.isFinite(minLat)) {
    return null
  }

  return [
    [minLat, minLng],
    [maxLat, maxLng],
  ]
}

function paddedPointBounds(lat: number, lng: number, pad = 0.006): LatLngBoundsExpression {
  return [
    [lat - pad, lng - pad],
    [lat + pad, lng + pad],
  ]
}

/**
 * Bounds for the current map selection.
 * Road selections do not use polyline geometry — callers should pass related points via MapFocus.
 */
export function boundsFromSelection(selection: MapSelection): LatLngBoundsExpression | null {
  if (selection.type === 'road') {
    return null
  }
  if (selection.type === 'project') {
    const { lat, lng } = selection.project.location
    return paddedPointBounds(lat, lng)
  }
  if (selection.type === 'facility') {
    const { lat, lng } = selection.facility.location
    return paddedPointBounds(lat, lng)
  }
  const { lat, lng } = selection.district.centroid
  return paddedPointBounds(lat, lng, 0.012)
}
