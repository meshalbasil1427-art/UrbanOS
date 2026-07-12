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

/** Bounds from a road's real LineString / MultiLineString components. */
export function boundsFromRoadGeometry(road: RoadGeoResponse): LatLngBoundsLiteral | null {
  const points: LatLngPoint[] = []
  for (const coord of flattenRoadCoordinates(road)) {
    const [lng, lat] = coord
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      points.push({ lat, lng })
    }
  }
  return accumulatePointBounds(points)
}

/** Bounds from district polygon rings (or centroid fallback). */
export function boundsFromDistrictGeometry(district: {
  centroid: LatLngPoint
  geometry?: { type: string; coordinates: unknown } | null
}): LatLngBoundsLiteral | null {
  const geometry = district.geometry
  if (!geometry) {
    return paddedPointBounds(district.centroid.lat, district.centroid.lng, 0.012)
  }
  const points: LatLngPoint[] = []
  if (geometry.type === 'Polygon') {
    for (const ring of geometry.coordinates as number[][][]) {
      for (const coord of ring) {
        const [lng, lat] = coord
        if (Number.isFinite(lat) && Number.isFinite(lng)) points.push({ lat, lng })
      }
    }
  } else if (geometry.type === 'MultiPolygon') {
    for (const polygon of geometry.coordinates as number[][][][]) {
      for (const ring of polygon) {
        for (const coord of ring) {
          const [lng, lat] = coord
          if (Number.isFinite(lat) && Number.isFinite(lng)) points.push({ lat, lng })
        }
      }
    }
  } else if (geometry.type === 'Point') {
    const [lng, lat] = geometry.coordinates as number[]
    return paddedPointBounds(lat, lng, 0.012)
  }
  return accumulatePointBounds(points) ?? paddedPointBounds(
    district.centroid.lat,
    district.centroid.lng,
    0.012,
  )
}

/**
 * Bounds for the current map selection using real geometries when available.
 */
export function boundsFromSelection(selection: MapSelection): LatLngBoundsLiteral | null {
  if (selection.type === 'road') {
    return boundsFromRoadGeometry(selection.road)
  }
  if (selection.type === 'project') {
    const { lat, lng } = selection.project.location
    return paddedPointBounds(lat, lng)
  }
  if (selection.type === 'facility') {
    const { lat, lng } = selection.facility.location
    return paddedPointBounds(lat, lng)
  }
  return boundsFromDistrictGeometry(selection.district)
}

/** Full UrbanOS coverage from repaired roads + markers + district centroids. */
export function boundsFromUrbanOsCoverage(input: {
  roads: RoadGeoResponse[]
  projects: ProjectGeoResponse[]
  facilities: FacilityGeoResponse[]
  districts: { centroid: LatLngPoint }[]
}): LatLngBoundsLiteral | null {
  const roadBounds = boundsFromRoads(input.roads)
  const markerBounds = boundsFromTrustedMarkers({
    projects: input.projects,
    facilities: input.facilities,
    districts: input.districts,
  })
  if (!roadBounds && !markerBounds) return null
  if (!roadBounds) return markerBounds
  if (!markerBounds) return roadBounds
  return {
    south: Math.min(roadBounds.south, markerBounds.south),
    west: Math.min(roadBounds.west, markerBounds.west),
    north: Math.max(roadBounds.north, markerBounds.north),
    east: Math.max(roadBounds.east, markerBounds.east),
  }
}
