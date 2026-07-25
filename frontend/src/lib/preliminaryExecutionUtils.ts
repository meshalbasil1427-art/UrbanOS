import type { RoadAdjacencyResponse, TrafficRecordResponse } from '../types/api'

export interface TrafficPressureSample {
  hour: number
  hourLabelAr: string
  trafficVolume: number
  averageSpeed: number
  congestionLevel: string
}

export interface TrafficPressureSummary {
  sampleCount: number
  highestPressure: TrafficPressureSample | null
  lowestPressure: TrafficPressureSample | null
}

export interface NearbyNetworkRoad {
  roadId: string
  distanceM: number
  direction: 'from_linked' | 'to_linked'
}

export const NO_RELIABLE_TIMING_SUGGESTION_AR =
  'لا تتوفر بيانات كافية لاقتراح موعد تنفيذ موثوق. يُحدد التوقيت بالتنسيق مع إدارة الحركة والجهة المنفذة.'

export const TRAFFIC_EVIDENCE_CAVEAT_AR =
  'هذه قراءات مساندة للمراجعة، وليست جدولة آلية للأعمال.'

export const NEARBY_NETWORK_ROADS_TITLE_AR = 'طرق متصلة قريبة في نموذج الشبكة'

export const NEARBY_NETWORK_ROADS_CAVEAT_AR = 'لا تمثل مسارات تحويل مروري معتمدة.'

type CanonicalTrafficCondition = 'light' | 'moderate' | 'high' | 'severe'

const TRAFFIC_CONDITION_ALIASES: Record<string, CanonicalTrafficCondition> = {
  low: 'light',
  free: 'light',
  medium: 'moderate',
  heavy: 'high',
  critical: 'severe',
}

const TRAFFIC_CONDITION_RANK: Record<CanonicalTrafficCondition, number> = {
  light: 0,
  moderate: 1,
  high: 2,
  severe: 3,
}

const TRAFFIC_CONDITION_LABEL_AR: Record<CanonicalTrafficCondition, string> = {
  light: 'منخفض',
  moderate: 'متوسط',
  high: 'مرتفع',
  severe: 'شديد',
}

export function normalizeTrafficCondition(level: string): CanonicalTrafficCondition | null {
  const normalized = level.trim().toLowerCase().replace(/[-\s]+/g, '_')
  if (normalized in TRAFFIC_CONDITION_ALIASES) {
    return TRAFFIC_CONDITION_ALIASES[normalized]
  }
  if (normalized in TRAFFIC_CONDITION_RANK) {
    return normalized as CanonicalTrafficCondition
  }
  return null
}

export function trafficConditionLabelAr(level: string): string {
  const normalized = normalizeTrafficCondition(level)
  return normalized ? TRAFFIC_CONDITION_LABEL_AR[normalized] : 'غير معروف'
}

function congestionRank(level: string): number {
  const normalized = normalizeTrafficCondition(level)
  return normalized ? TRAFFIC_CONDITION_RANK[normalized] : TRAFFIC_CONDITION_RANK.moderate
}

function formatHourLabelAr(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24
  return `${String(normalized).padStart(2, '0')}:00`
}

function compareTrafficRecordsAscending(
  a: TrafficRecordResponse,
  b: TrafficRecordResponse,
): number {
  const congestionDiff = congestionRank(a.congestion_level) - congestionRank(b.congestion_level)
  if (congestionDiff !== 0) return congestionDiff

  const volumeDiff = a.traffic_volume - b.traffic_volume
  if (volumeDiff !== 0) return volumeDiff

  return b.average_speed - a.average_speed
}

function toSample(record: TrafficRecordResponse): TrafficPressureSample {
  return {
    hour: record.hour,
    hourLabelAr: formatHourLabelAr(record.hour),
    trafficVolume: record.traffic_volume,
    averageSpeed: record.average_speed,
    congestionLevel: record.congestion_level,
  }
}

/**
 * Reference-only traffic pressure evidence for a road — the highest and
 * lowest congestion samples available in the model. This is explicitly
 * NOT a scheduling recommendation (HD-09): no execution window, no
 * suggested start time, only supporting evidence for a human reviewer.
 */
export function buildTrafficPressureSummary(
  linkedRoadId: string,
  trafficByRoadId: Map<string, TrafficRecordResponse[]>,
): TrafficPressureSummary {
  const records = trafficByRoadId.get(linkedRoadId)
  if (!records || records.length === 0) {
    return { sampleCount: 0, highestPressure: null, lowestPressure: null }
  }

  const sorted = [...records].sort(compareTrafficRecordsAscending)
  return {
    sampleCount: records.length,
    lowestPressure: toSample(sorted[0]),
    highestPressure: toSample(sorted[sorted.length - 1]),
  }
}

/**
 * Roads connected to the linked road in the network model. This is
 * reference-only adjacency data — NOT a computed alternative route or an
 * approved traffic diversion (HD-10 / municipal Arabic system item 10).
 */
export function buildNearbyNetworkRoads(
  linkedRoadId: string,
  roadAdjacency: RoadAdjacencyResponse[],
): NearbyNetworkRoad[] {
  const nearby: NearbyNetworkRoad[] = []
  const seen = new Set<string>()

  for (const link of roadAdjacency) {
    if (link.source_road_id === linkedRoadId) {
      if (!seen.has(link.target_road_id)) {
        seen.add(link.target_road_id)
        nearby.push({
          roadId: link.target_road_id,
          distanceM: link.distance_m,
          direction: 'from_linked',
        })
      }
    }

    if (link.target_road_id === linkedRoadId) {
      if (!seen.has(link.source_road_id)) {
        seen.add(link.source_road_id)
        nearby.push({
          roadId: link.source_road_id,
          distanceM: link.distance_m,
          direction: 'to_linked',
        })
      }
    }
  }

  return nearby.sort((a, b) => a.distanceM - b.distanceM)
}
