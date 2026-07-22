import { getTomTomApiKey } from './tomTomConfig'
import { roadGeometryPaths } from './geoGeometry'
import type { GeoPoint, RoadGeoResponse } from '../types/api'
import type {
  AlternativeRoute,
  LiveTrafficEvidence,
  LiveTrafficIncident,
} from '../types/tomTom'

const REQUEST_TIMEOUT_MS = 10_000
const CACHE_TTL_MS = 60_000
const DIRECT_INCIDENT_DISTANCE_METERS = 350

interface CacheEntry<T> {
  value: T
  expiresAt: number
}

const cache = new Map<string, CacheEntry<unknown>>()
const pending = new Map<string, Promise<unknown>>()

function safeNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const response = await fetch(url, { ...init, signal: controller.signal })
    if (!response.ok) throw new Error(`TomTom request failed (${response.status})`)
    return (await response.json()) as T
  } finally {
    window.clearTimeout(timeout)
  }
}

async function cachedRequest<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const found = cache.get(key) as CacheEntry<T> | undefined
  if (found && found.expiresAt > Date.now()) return found.value
  const active = pending.get(key) as Promise<T> | undefined
  if (active) return active
  const request = loader().then((value) => {
    cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS })
    return value
  }).finally(() => pending.delete(key))
  pending.set(key, request)
  return request
}

export function clearTomTomEvidenceCache(roadId: string): void {
  for (const key of cache.keys()) {
    if (key.startsWith(`${roadId}:`)) cache.delete(key)
  }
}

export function roadEvidenceAnchors(road: RoadGeoResponse): {
  start: GeoPoint
  end: GeoPoint
  midpoint: GeoPoint
  bbox: string
} | null {
  const paths = roadGeometryPaths(road.geometry)
  const points = paths.reduce((longest, path) => path.length > longest.length ? path : longest, [] as typeof paths[number])
  if (points.length < 2) return null
  const start = points[0]
  const end = points[points.length - 1]
  const midpoint = points[Math.floor(points.length / 2)]
  let west = Infinity
  let south = Infinity
  let east = -Infinity
  let north = -Infinity
  for (const point of points) {
    west = Math.min(west, point.lng)
    south = Math.min(south, point.lat)
    east = Math.max(east, point.lng)
    north = Math.max(north, point.lat)
  }
  const pad = 0.004
  return {
    start,
    end,
    midpoint,
    bbox: `${west - pad},${south - pad},${east + pad},${north + pad}`,
  }
}

export async function fetchLiveTraffic(
  road: RoadGeoResponse,
): Promise<LiveTrafficEvidence> {
  const anchors = roadEvidenceAnchors(road)
  if (!anchors) throw new Error('Road geometry does not provide a valid traffic point')
  return cachedRequest(`${road.road_id}:flow`, async () => {
    const point = `${anchors.midpoint.lat},${anchors.midpoint.lng}`
    const url = `https://api.tomtom.com/traffic/services/4/flowSegmentData/relative0/14/json?point=${point}&unit=KMPH&key=${encodeURIComponent(getTomTomApiKey())}`
    const payload = await fetchJson<{ flowSegmentData?: Record<string, unknown> }>(url)
    const data = payload.flowSegmentData ?? {}
    const currentTravelTimeSeconds = safeNumber(data.currentTravelTime)
    const freeFlowTravelTimeSeconds = safeNumber(data.freeFlowTravelTime)
    const delaySeconds = Math.max(0, currentTravelTimeSeconds - freeFlowTravelTimeSeconds)
    return {
      currentSpeedKph: safeNumber(data.currentSpeed),
      freeFlowSpeedKph: safeNumber(data.freeFlowSpeed),
      currentTravelTimeSeconds,
      freeFlowTravelTimeSeconds,
      delaySeconds,
      delayPercent: freeFlowTravelTimeSeconds > 0
        ? Math.round((delaySeconds / freeFlowTravelTimeSeconds) * 100)
        : 0,
      confidence: safeNumber(data.confidence),
      roadClosure: data.roadClosure === true,
      functionalRoadClass: typeof data.frc === 'string' ? data.frc : 'غير متاح',
      observedAt: new Date().toISOString(),
      source: 'TomTom Traffic Flow Segment Data v4',
      coordinate: anchors.midpoint,
    }
  })
}

function incidentCategoryAr(category: string): string {
  const labels: Record<string, string> = {
    accident: 'حادث مروري',
    jam: 'ازدحام',
    roadworks: 'أعمال طريق',
    roadClosed: 'إغلاق طريق',
    laneClosed: 'إغلاق مسار',
    brokenDownVehicle: 'مركبة متعطلة',
  }
  return labels[category] ?? 'واقعة مرورية'
}

function collectIncidentCoordinates(value: unknown, output: GeoPoint[] = []): GeoPoint[] {
  if (!Array.isArray(value)) return output
  if (value.length >= 2 && typeof value[0] === 'number' && typeof value[1] === 'number') {
    output.push({ lng: value[0], lat: value[1] })
    return output
  }
  for (const child of value) collectIncidentCoordinates(child, output)
  return output
}

function distanceToSegmentMeters(point: GeoPoint, start: GeoPoint, end: GeoPoint): number {
  const metersPerDegreeLat = 111_320
  const metersPerDegreeLng = metersPerDegreeLat * Math.cos((point.lat * Math.PI) / 180)
  const startX = (start.lng - point.lng) * metersPerDegreeLng
  const startY = (start.lat - point.lat) * metersPerDegreeLat
  const endX = (end.lng - point.lng) * metersPerDegreeLng
  const endY = (end.lat - point.lat) * metersPerDegreeLat
  const dx = endX - startX
  const dy = endY - startY
  const denominator = dx * dx + dy * dy
  if (denominator === 0) return Math.hypot(startX, startY)
  const ratio = Math.max(0, Math.min(1, -(startX * dx + startY * dy) / denominator))
  return Math.hypot(startX + ratio * dx, startY + ratio * dy)
}

function distanceToRoadMeters(point: GeoPoint, road: RoadGeoResponse): number {
  let closest = Number.POSITIVE_INFINITY
  for (const path of roadGeometryPaths(road.geometry)) {
    for (let index = 1; index < path.length; index += 1) {
      closest = Math.min(closest, distanceToSegmentMeters(point, path[index - 1], path[index]))
    }
  }
  return closest
}

export async function fetchNearbyIncidents(
  road: RoadGeoResponse,
): Promise<LiveTrafficIncident[]> {
  const anchors = roadEvidenceAnchors(road)
  if (!anchors) return []
  return cachedRequest(`${road.road_id}:incidents`, async () => {
    const url = `https://api.tomtom.com/maps/orbis/traffic/incidents/details?apiVersion=2&bbox=${anchors.bbox}&timeValidity=present&key=${encodeURIComponent(getTomTomApiKey())}`
    const payload = await fetchJson<{ incidents?: Array<Record<string, unknown>> }>(url, {
      headers: {
        Attributes: 'incidents(type,geometry(type,coordinates),properties(iconCategory))',
      },
    })
    return (payload.incidents ?? []).flatMap((incident, index) => {
      const properties = (incident.properties ?? {}) as Record<string, unknown>
      const geometry = (incident.geometry ?? {}) as Record<string, unknown>
      const category = typeof properties.iconCategory === 'string'
        ? properties.iconCategory
        : typeof incident.type === 'string' ? incident.type : 'incident'
      const categoryAr = incidentCategoryAr(category)
      const coordinates = collectIncidentCoordinates(geometry.coordinates)
      const distanceMeters = coordinates.length > 0
        ? Math.min(...coordinates.map((point) => distanceToRoadMeters(point, road)))
        : Number.POSITIVE_INFINITY
      if (!Number.isFinite(distanceMeters) || distanceMeters > DIRECT_INCIDENT_DISTANCE_METERS) {
        return []
      }
      const roundedDistance = Math.round(distanceMeters)
      return [{
        id: typeof incident.id === 'string' ? incident.id : `${road.road_id}-${index}`,
        category,
        categoryAr,
        descriptionAr: typeof properties.description === 'string'
          ? properties.description
          : `${categoryAr} ضمن النطاق القريب من الطريق المحدد.`,
        delaySeconds: typeof properties.delay === 'number' ? properties.delay : null,
        magnitude: typeof properties.magnitudeOfDelay === 'number'
          ? properties.magnitudeOfDelay
          : null,
        coordinates,
        directRelevance: true,
        relevanceReasonAr: roundedDistance <= 35
          ? `${categoryAr} يتقاطع مع ممر الطريق المحدد.`
          : `${categoryAr} على بعد ${roundedDistance} مترًا من ممر الطريق المحدد.`,
        distanceMeters: roundedDistance,
      }]
    }).sort((a, b) =>
      (a.distanceMeters ?? Number.POSITIVE_INFINITY) -
      (b.distanceMeters ?? Number.POSITIVE_INFINITY),
    )
  })
}

export async function fetchAlternativeRoutes(
  road: RoadGeoResponse,
): Promise<AlternativeRoute[]> {
  const anchors = roadEvidenceAnchors(road)
  if (!anchors) return []
  return cachedRequest(`${road.road_id}:routes`, async () => {
    const locations = `${anchors.start.lat},${anchors.start.lng}:${anchors.end.lat},${anchors.end.lng}`
    const url = `https://api.tomtom.com/maps/orbis/routing/calculateRoute/${locations}/json?apiVersion=2&traffic=live&travelMode=car&routeType=efficient&routeRepresentation=polyline&maxAlternatives=2&alternativeType=anyRoute&key=${encodeURIComponent(getTomTomApiKey())}`
    const payload = await fetchJson<{ routes?: Array<Record<string, unknown>> }>(url)
    const routes: AlternativeRoute[] = (payload.routes ?? []).slice(0, 3).map((route, index) => {
      const summary = (route.summary ?? {}) as Record<string, unknown>
      const legs = Array.isArray(route.legs) ? route.legs as Array<Record<string, unknown>> : []
      const geometry: GeoPoint[] = []
      for (const leg of legs) {
        const points = Array.isArray(leg.points) ? leg.points as Array<Record<string, unknown>> : []
        for (const point of points) {
          if (typeof point.latitude === 'number' && typeof point.longitude === 'number') {
            geometry.push({ lat: point.latitude, lng: point.longitude })
          }
        }
      }
      return {
        id: `${road.road_id}-route-${index + 1}`,
        distanceMeters: safeNumber(summary.lengthInMeters),
        travelTimeSeconds: safeNumber(summary.travelTimeInSeconds),
        trafficDelaySeconds: safeNumber(summary.trafficDelayInSeconds),
        geometry,
        isPrimary: index === 0,
        source: 'TomTom Orbis Routing v2',
      }
    })
    return routes.filter((route) => route.geometry.length >= 2)
  })
}
