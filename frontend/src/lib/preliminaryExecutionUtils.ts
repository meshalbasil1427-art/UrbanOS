import type { RoadAdjacencyResponse, TrafficRecordResponse } from '../types/api'

export interface PreliminaryExecutionWindow {
  hour: number
  hourLabelAr: string
  trafficVolume: number
  averageSpeed: number
  congestionLevel: string
  explanation: string
}

export interface PreliminaryAlternativeRoad {
  roadId: string
  connectionType: string
  distanceM: number
  direction: 'from_linked' | 'to_linked'
}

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

function compareTrafficRecords(a: TrafficRecordResponse, b: TrafficRecordResponse): number {
  const congestionDiff = congestionRank(a.congestion_level) - congestionRank(b.congestion_level)
  if (congestionDiff !== 0) return congestionDiff

  const volumeDiff = a.traffic_volume - b.traffic_volume
  if (volumeDiff !== 0) return volumeDiff

  return b.average_speed - a.average_speed
}

export function buildPreliminaryExecutionWindows(
  linkedRoadId: string,
  trafficByRoadId: Map<string, TrafficRecordResponse[]>,
  maxWindows = 3,
): PreliminaryExecutionWindow[] {
  const records = trafficByRoadId.get(linkedRoadId)
  if (!records || records.length === 0) return []

  const sorted = [...records].sort(compareTrafficRecords)
  const windows: PreliminaryExecutionWindow[] = []
  const usedHours = new Set<number>()

  for (const record of sorted) {
    if (usedHours.has(record.hour)) continue
    usedHours.add(record.hour)

    windows.push({
      hour: record.hour,
      hourLabelAr: formatHourLabelAr(record.hour),
      trafficVolume: record.traffic_volume,
      averageSpeed: record.average_speed,
      congestionLevel: record.congestion_level,
      explanation:
        'مقترح أولي حسب البيانات المتاحة — ساعة بأقل ازدحام مسجّل على الطريق المرتبط (ليست محاكاة مرورية).',
    })

    if (windows.length >= maxWindows) break
  }

  return windows
}

export function buildPreliminaryAlternativeRoads(
  linkedRoadId: string,
  roadAdjacency: RoadAdjacencyResponse[],
): PreliminaryAlternativeRoad[] {
  const alternatives: PreliminaryAlternativeRoad[] = []
  const seen = new Set<string>()

  for (const link of roadAdjacency) {
    if (link.source_road_id === linkedRoadId) {
      if (!seen.has(link.target_road_id)) {
        seen.add(link.target_road_id)
        alternatives.push({
          roadId: link.target_road_id,
          connectionType: link.connection_type,
          distanceM: link.distance_m,
          direction: 'from_linked',
        })
      }
    }

    if (link.target_road_id === linkedRoadId) {
      if (!seen.has(link.source_road_id)) {
        seen.add(link.source_road_id)
        alternatives.push({
          roadId: link.source_road_id,
          connectionType: link.connection_type,
          distanceM: link.distance_m,
          direction: 'to_linked',
        })
      }
    }
  }

  return alternatives.sort((a, b) => a.distanceM - b.distanceM)
}

export function connectionTypeLabelAr(connectionType: string): string {
  const labels: Record<string, string> = {
    arterial_intersection: 'تقاطع شرياني',
    arterial_link: 'وصل شرياني',
    highway_ramp: 'مدخل/مخرج سريع',
    collector_link: 'وصل جامع',
    local_link: 'وصل محلي',
  }
  return labels[connectionType] ?? connectionType.replace(/_/g, ' ')
}
