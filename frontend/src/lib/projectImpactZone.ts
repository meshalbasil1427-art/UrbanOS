import { districtGeometryPaths, roadGeometryPaths } from './geoGeometry'
import type {
  DistrictGeoResponse,
  FacilityGeoResponse,
  ProjectGeoResponse,
  ProjectResponse,
  RoadGeoResponse,
  UIIResult,
  URIResult,
} from '../types/api'
import type { LiveTrafficEvidence } from '../types/tomTom'
import type { ProjectImpactFactor, ProjectImpactZone } from '../types/mapDecision'

const EARTH_RADIUS_METERS = 6_371_000
const LONG_DURATION_DAYS = 120
const MIN_EXTENDED_RADIUS_METERS = 300
const MAX_EXTENDED_RADIUS_METERS = 1_500

const LOCAL_WORK_TYPES = new Set([
  'pavement_marking',
  'streetlight_upgrade',
  'speed_bump_installation',
  'hydrant_installation',
  'leak_detection',
  'median_landscaping',
])

const MAJOR_WORK_TYPES = new Set([
  'road_widening',
  'bridge_maintenance',
  'pipeline_replacement',
  'main_line_repair',
  'drainage_upgrade',
])

function toRadians(value: number): number {
  return (value * Math.PI) / 180
}

export function distanceMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const dLat = toRadians(b.lat - a.lat)
  const dLng = toRadians(b.lng - a.lng)
  const lat1 = toRadians(a.lat)
  const lat2 = toRadians(b.lat)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(h))
}

function pointInRing(
  point: { lat: number; lng: number },
  ring: { lat: number; lng: number }[],
): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const current = ring[i]
    const previous = ring[j]
    const intersects =
      current.lat > point.lat !== previous.lat > point.lat &&
      point.lng <
        ((previous.lng - current.lng) * (point.lat - current.lat)) /
          (previous.lat - current.lat || Number.EPSILON) +
          current.lng
    if (intersects) inside = !inside
  }
  return inside
}

function districtContainsPoint(
  district: DistrictGeoResponse,
  point: { lat: number; lng: number },
): boolean {
  return districtGeometryPaths(district.geometry).some(
    (polygon) => polygon[0] && pointInRing(point, polygon[0]),
  )
}

function durationDays(project: ProjectResponse | undefined): number | null {
  if (!project?.planned_start || !project.planned_end) return null
  const start = Date.parse(project.planned_start)
  const end = Date.parse(project.planned_end)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null
  return Math.ceil((end - start) / 86_400_000)
}

function baseRadius(projectType: string | null, roadType: string | null): number {
  if (projectType && LOCAL_WORK_TYPES.has(projectType)) return 340
  if (projectType && MAJOR_WORK_TYPES.has(projectType)) return 760
  if (roadType === 'highway' || roadType === 'arterial') return 680
  if (roadType === 'collector') return 520
  return 430
}

function classificationForRadius(radius: number): ProjectImpactZone['classification'] {
  if (radius >= 1_150) return 'severe'
  if (radius >= 800) return 'high'
  if (radius >= 500) return 'moderate'
  return 'low'
}

export interface CalculateImpactZoneInput {
  project: ProjectGeoResponse
  operational?: ProjectResponse
  road?: RoadGeoResponse
  uii?: UIIResult
  uri?: URIResult
  districts: DistrictGeoResponse[]
  facilities: FacilityGeoResponse[]
  projects: ProjectGeoResponse[]
  liveTraffic?: LiveTrafficEvidence | null
  publicCommunicationPriority?: boolean
}

export function calculateProjectImpactZone(
  input: CalculateImpactZoneInput,
): ProjectImpactZone {
  const factors: ProjectImpactFactor[] = []
  let radius = baseRadius(input.project.project_type, input.road?.road_type ?? null)
  factors.push({
    key: 'base',
    arabicLabel: 'نوع المشروع وتصنيف الطريق',
    effect: 'neutral',
    explanation: `بدأ التقدير من نطاق أساسي قدره ${radius} مترًا.`,
  })

  if (input.uii && ['High', 'Severe', 'Critical'].includes(input.uii.band)) {
    radius *= 1.22
    factors.push({
      key: 'project-impact',
      arabicLabel: 'مستوى أثر المشروع',
      effect: 'increase',
      explanation: 'رفع مستوى الأثر نطاق المراجعة المكانية.',
    })
  }

  const days = durationDays(input.operational)
  if (days != null && days >= LONG_DURATION_DAYS) {
    radius *= 1.16
    factors.push({
      key: 'duration',
      arabicLabel: 'مدة التنفيذ',
      effect: 'increase',
      explanation: `مدة التنفيذ ${days} يومًا، وهي مدة ممتدة في النموذج.`,
    })
  }

  if (input.uri && input.uri.final_score <= 59) {
    radius *= 1.12
    factors.push({
      key: 'road-reliability',
      arabicLabel: 'موثوقية الطريق',
      effect: 'increase',
      explanation: 'انخفاض موثوقية الطريق وسّع نطاق المراجعة المحتمل.',
    })
  }

  if (input.liveTraffic && input.liveTraffic.delayPercent >= 25) {
    radius *= 1.08
    factors.push({
      key: 'live-delay',
      arabicLabel: 'التأخير المروري الحالي',
      effect: 'increase',
      explanation: 'أضيف تعديل محدود بسبب التأخير الحالي من TomTom؛ لا يغير درجة راصد.',
    })
  }

  if (input.publicCommunicationPriority) {
    radius *= 1.1
    factors.push({
      key: 'public-communication',
      arabicLabel: 'أولوية التواصل المجتمعي',
      effect: 'increase',
      explanation: 'إشارة التواصل رفعت نطاق الوعي الممتد بصورة محدودة.',
    })
  }

  const nearbyFacilityCount = input.facilities.filter(
    (facility) => distanceMeters(input.project.location, facility.location) <= radius,
  ).length
  if (nearbyFacilityCount > 0) {
    radius *= Math.min(1.12, 1.04 + nearbyFacilityCount * 0.02)
    factors.push({
      key: 'sensitive-facilities',
      arabicLabel: 'المرافق الحساسة القريبة',
      effect: 'increase',
      explanation: `وجد النموذج ${nearbyFacilityCount} من المرافق الحساسة قرب المشروع.`,
    })
  }

  const extendedRadiusMeters = Math.round(
    Math.min(MAX_EXTENDED_RADIUS_METERS, Math.max(MIN_EXTENDED_RADIUS_METERS, radius)),
  )
  const affectedFacilityIds = input.facilities
    .filter(
      (facility) =>
        distanceMeters(input.project.location, facility.location) <= extendedRadiusMeters,
    )
    .map((facility) => facility.facility_id)
  const relatedProjectIds = input.projects
    .filter(
      (project) =>
        project.project_id !== input.project.project_id &&
        distanceMeters(input.project.location, project.location) <= extendedRadiusMeters,
    )
    .map((project) => project.project_id)
  const affectedDistrictIds = input.districts
    .filter(
      (district) =>
        districtContainsPoint(district, input.project.location) ||
        distanceMeters(input.project.location, district.centroid) <= extendedRadiusMeters,
    )
    .map((district) => district.district_name)
  const hasRoadGeometry = Boolean(
    input.road && roadGeometryPaths(input.road.geometry).some((path) => path.length >= 2),
  )

  return {
    projectId: input.project.project_id,
    center: input.project.location,
    directRadiusMeters: Math.max(150, Math.round(extendedRadiusMeters * 0.32)),
    highRadiusMeters: Math.max(250, Math.round(extendedRadiusMeters * 0.64)),
    extendedRadiusMeters,
    corridorBufferMeters: hasRoadGeometry
      ? Math.max(35, Math.round(extendedRadiusMeters * 0.08))
      : null,
    classification: classificationForRadius(extendedRadiusMeters),
    contributingFactors: factors,
    affectedDistrictIds,
    affectedFacilityIds,
    affectedRoadIds: input.road ? [input.road.road_id] : [],
    relatedProjectIds,
    isPrototypeEstimate: true,
  }
}

export const IMPACT_ZONE_DISCLOSURE_AR =
  'نطاق التأثر تقديري ضمن النموذج الأولي، ويحتاج إلى معايرة ببيانات الحركة والكثافة السكانية وخطة إدارة المرور الفعلية.'
