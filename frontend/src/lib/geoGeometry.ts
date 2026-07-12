/** GeoJSON ↔ Google Maps path helpers for G2-C operational map. */

export type LngLat = [number, number]

export interface LatLngLiteral {
  lat: number
  lng: number
}

export function lngLatToLiteral(coord: number[]): LatLngLiteral {
  const [lng, lat] = coord
  return { lat, lng }
}

export function lineStringPaths(coordinates: number[][]): LatLngLiteral[] {
  return coordinates.map(lngLatToLiteral)
}

/** Each MultiLineString component stays separate — never invent connectors. */
export function multiLineStringPaths(coordinates: number[][][]): LatLngLiteral[][] {
  return coordinates.map(lineStringPaths)
}

export function roadGeometryPaths(geometry: {
  type: string
  coordinates: unknown
}): LatLngLiteral[][] {
  if (geometry.type === 'LineString') {
    return [lineStringPaths(geometry.coordinates as number[][])]
  }
  if (geometry.type === 'MultiLineString') {
    return multiLineStringPaths(geometry.coordinates as number[][][])
  }
  return []
}

/** Polygon rings as Google paths (outer + holes). */
export function polygonPaths(coordinates: number[][][]): LatLngLiteral[][] {
  return coordinates.map((ring) => ring.map(lngLatToLiteral))
}

export function districtGeometryPaths(geometry: {
  type: string
  coordinates: unknown
} | null | undefined): LatLngLiteral[][][] {
  if (!geometry) return []
  if (geometry.type === 'Polygon') {
    return [polygonPaths(geometry.coordinates as number[][][])]
  }
  if (geometry.type === 'MultiPolygon') {
    return (geometry.coordinates as number[][][][]).map(polygonPaths)
  }
  return []
}

export function boundsFromLiterals(points: LatLngLiteral[]): {
  south: number
  west: number
  north: number
  east: number
} | null {
  if (points.length === 0) return null
  let south = Infinity
  let west = Infinity
  let north = -Infinity
  let east = -Infinity
  for (const p of points) {
    south = Math.min(south, p.lat)
    north = Math.max(north, p.lat)
    west = Math.min(west, p.lng)
    east = Math.max(east, p.lng)
  }
  if (!Number.isFinite(south)) return null
  return { south, west, north, east }
}

export function flattenPathArrays(paths: LatLngLiteral[][]): LatLngLiteral[] {
  return paths.flat()
}
