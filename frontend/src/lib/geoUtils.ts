import type {
  FacilityGeoResponse,
  GeoLineString,
  MapSelection,
  ProjectGeoResponse,
  RoadGeoResponse,
} from '../types/api'

export interface LatLngPoint {
  lat: number
  lng: number
}

export interface LatLngBoundsLiteral {
  south: number
  west: number
  north: number
  east: number
}

/** GeoJSON [lng, lat] → { lat, lng } */
export function geoJsonToLatLng(coordinate: number[]): LatLngPoint {
  const [lng, lat] = coordinate
  return { lat, lng }
}

/** Convert a GeoJSON LineString to lat/lng points (not rendered in G1). */
export function lineStringToLatLng(geometry: GeoLineString): LatLngPoint[] {
  return geometry.coordinates.map(geoJsonToLatLng)
}

function flattenRoadCoordinates(road: RoadGeoResponse): number[][] {
  if (road.geometry.type === 'MultiLineString') {
    return (road.geometry.coordinates as number[][][]).flat()
  }
  return road.geometry.coordinates as number[][]
}

export const RIYADH_FALLBACK_CENTER: LatLngPoint = { lat: 24.7136, lng: 46.6753 }
export const RIYADH_DEFAULT_ZOOM = 12

function accumulatePointBounds(points: LatLngPoint[]): LatLngBoundsLiteral | null {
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

  return {
    south: minLat,
    west: minLng,
    north: maxLat,
    east: maxLng,
  }
}

/**
 * Bounds from approximate point markers only.
 * Do not use synthetic road polylines for map framing.
 */
export function boundsFromPoints(points: LatLngPoint[]): LatLngBoundsLiteral | null {
  return accumulatePointBounds(points)
}

/** Bounds around projects + facilities related to a selected road. */
export function boundsFromRoadRelatedPoints(
  projects: ProjectGeoResponse[],
  facilities: FacilityGeoResponse[],
): LatLngBoundsLiteral | null {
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
}): LatLngBoundsLiteral | null {
  const points: LatLngPoint[] = [
    ...input.projects.map((project) => project.location),
    ...input.facilities.map((facility) => facility.location),
    ...input.districts.map((district) => district.centroid),
  ]
  return accumulatePointBounds(points)
}

/** @deprecated Prefer boundsFromTrustedMarkers — road polylines are not trusted. */
export function boundsFromRoads(roads: RoadGeoResponse[]): LatLngBoundsLiteral | null {
  let minLat = Infinity
  let maxLat = -Infinity
  let minLng = Infinity
  let maxLng = -Infinity

  for (const road of roads) {
    for (const coord of flattenRoadCoordinates(road)) {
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

  return {
    south: minLat,
    west: minLng,
    north: maxLat,
    east: maxLng,
  }
}

function paddedPointBounds(lat: number, lng: number, pad = 0.006): LatLngBoundsLiteral {
  return {
    south: lat - pad,
    west: lng - pad,
    north: lat + pad,
    east: lng + pad,
  }
}

/**
 * Bounds for the current map selection.
 * Road selections do not use polyline geometry — callers should pass related points via camera controller.
 */
export function boundsFromSelection(selection: MapSelection): LatLngBoundsLiteral | null {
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
