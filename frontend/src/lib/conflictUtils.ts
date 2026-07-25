import {
  agencyLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
  uoiBandLabelAr,
  unavailableLabel,
  projectStatusLabelAr,
  formatProjectDateRange,
} from './displayLabels'
import type {
  ProjectGeoResponse,
  ProjectResponse,
  RoadAdjacencyResponse,
  RoadGeoResponse,
  UOIPairResult,
} from '../types/api'

export type ConflictSource = 'uoi' | 'primary_match'

export interface ConflictProjectSide {
  projectId: string
  typeLabelAr: string
  agencyLabelAr: string
  dateLabel: string
  statusLabel: string
  roadId: string
}

export interface ProjectConflictOpportunity {
  id: string
  source: ConflictSource
  roadNameAr: string
  roadContextAr: string
  projectA: ConflictProjectSide
  projectB: ConflictProjectSide
  uoiScore: number | null
  uoiBand: string | null
  uoiBandAr: string | null
  whyItMatters: string
  reviewNote: string
  sortScore: number
}

function hasText(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function buildRoadLookup(roads: RoadGeoResponse[]): Map<string, RoadGeoResponse> {
  return new Map(roads.map((road) => [road.road_id, road]))
}

function buildGeoProjectLookup(
  projects: ProjectGeoResponse[],
): Map<string, ProjectGeoResponse> {
  return new Map(projects.map((project) => [project.project_id, project]))
}

function buildProjectSide(
  projectId: string,
  geoByProjectId: Map<string, ProjectGeoResponse>,
  projectsById: Map<string, ProjectResponse>,
): ConflictProjectSide {
  const geo = geoByProjectId.get(projectId)
  const operational = projectsById.get(projectId)
  const projectType = geo?.project_type ?? operational?.project_type

  return {
    projectId,
    typeLabelAr: projectTypeLabelAr(projectType),
    agencyLabelAr: agencyLabelAr(operational?.agency ?? null),
    dateLabel: formatProjectDateRange(operational?.planned_start, operational?.planned_end),
    statusLabel: projectStatusLabelAr(geo?.status ?? operational?.status),
    roadId: geo?.road_id ?? operational?.road_id ?? '',
  }
}

function roadNameForId(
  roadId: string,
  roadLookup: Map<string, RoadGeoResponse>,
): string {
  if (!roadId) return unavailableLabel()
  const road = roadLookup.get(roadId)
  return roadNameLabelAr(road?.road_name)
}

function buildRoadContext(
  roadIdA: string,
  roadIdB: string,
  roadLookup: Map<string, RoadGeoResponse>,
  adjacentRoads: Set<string> | null,
): { roadNameAr: string; roadContextAr: string } {
  const nameA = roadNameForId(roadIdA, roadLookup)
  const nameB = roadNameForId(roadIdB, roadLookup)

  if (roadIdA && roadIdA === roadIdB) {
    return {
      roadNameAr: nameA,
      roadContextAr: 'نفس الطريق',
    }
  }

  const adjacent =
    adjacentRoads &&
    roadIdA &&
    roadIdB &&
    (adjacentRoads.has(`${roadIdA}|${roadIdB}`) || adjacentRoads.has(`${roadIdB}|${roadIdA}`))

  if (adjacent) {
    return {
      roadNameAr: `${nameA} · ${nameB}`,
      roadContextAr: 'طرق مجاورة في النموذج',
    }
  }

  return {
    roadNameAr: roadIdA === roadIdB ? nameA : `${nameA} · ${nameB}`,
    roadContextAr: roadIdA === roadIdB ? 'نفس الطريق' : 'ممرات مختلفة في النموذج',
  }
}

function buildAdjacentRoadSet(
  adjacency: RoadAdjacencyResponse[],
): Set<string> {
  const pairs = new Set<string>()
  for (const link of adjacency) {
    pairs.add(`${link.source_road_id}|${link.target_road_id}`)
    pairs.add(`${link.target_road_id}|${link.source_road_id}`)
  }
  return pairs
}

function buildUoiWhyItMatters(breakdown: UOIPairResult['breakdown']): string {
  const reasons: string[] = []

  if (breakdown.spatial_proximity_score >= 60) {
    reasons.push('المشروعان يؤثران على نفس الممر أو ممرات متجاورة')
  }
  if (breakdown.temporal_proximity_score >= 50) {
    reasons.push('الفترات الزمنية المخططة متقاربة')
  }
  if (breakdown.combined_disruption_score >= 50) {
    reasons.push('احتمال تأثير مزدوج على حركة المرور')
  }
  if (breakdown.fragility_overlap_score >= 40) {
    reasons.push('تداخل في مناطق طرق ذات حساسية تشغيلية')
  }
  if (breakdown.shared_facility_exposure_score >= 20) {
    reasons.push('تعرّض مشترك لمرافق على نفس المحور')
  }
  if (breakdown.project_type_compatibility_score >= 50) {
    reasons.push('أنواع الأعمال قد تتطلب تنسيقًا بين الجهات')
  }

  if (reasons.length === 0) {
    return 'إشارة إلى فرصة تنسيق تستحق المراجعة بين الجهات المعنية.'
  }

  return reasons.join(' · ')
}

function buildUoiReviewNote(score: number, band: string): string {
  if (score >= 70 || band === 'Strong' || band === 'Critical') {
    return 'فرصة تنسيق للمراجعة — تستدعي الحالة مراجعة التوقيت ونطاقات التنفيذ بين الجهات ذات العلاقة'
  }
  if (score >= 50 || band === 'High') {
    return 'فرصة تنسيق للمراجعة — احتمال تكرار حفر أو تأثير مزدوج على الطريق'
  }
  return 'فرصة تنسيق للمراجعة — للاطلاع والمتابعة بين الجهات'
}

function datesOverlap(
  startA: string | undefined,
  endA: string | undefined,
  startB: string | undefined,
  endB: string | undefined,
): boolean {
  if (!hasText(startA) || !hasText(endA) || !hasText(startB) || !hasText(endB)) {
    return false
  }
  return startA <= endB && startB <= endA
}

function pairKey(projectA: string, projectB: string): string {
  return projectA < projectB ? `${projectA}|${projectB}` : `${projectB}|${projectA}`
}

export function buildUoiConflictOpportunities(input: {
  uoiPairs: UOIPairResult[]
  geoProjects: ProjectGeoResponse[]
  geoRoads: RoadGeoResponse[]
  projectsById: Map<string, ProjectResponse>
  roadAdjacency: RoadAdjacencyResponse[]
}): ProjectConflictOpportunity[] {
  const geoByProjectId = buildGeoProjectLookup(input.geoProjects)
  const roadLookup = buildRoadLookup(input.geoRoads)
  const adjacentRoads = buildAdjacentRoadSet(input.roadAdjacency)

  return [...input.uoiPairs]
    .sort((a, b) => b.final_score - a.final_score)
    .map((pair) => {
      const projectA = buildProjectSide(pair.project_id_a, geoByProjectId, input.projectsById)
      const projectB = buildProjectSide(pair.project_id_b, geoByProjectId, input.projectsById)
      const { roadNameAr, roadContextAr } = buildRoadContext(
        projectA.roadId,
        projectB.roadId,
        roadLookup,
        adjacentRoads,
      )

      return {
        id: `uoi-${pair.project_id_a}-${pair.project_id_b}`,
        source: 'uoi' as const,
        roadNameAr,
        roadContextAr,
        projectA,
        projectB,
        uoiScore: pair.final_score,
        uoiBand: pair.band,
        uoiBandAr: uoiBandLabelAr(pair.band),
        whyItMatters: buildUoiWhyItMatters(pair.breakdown),
        reviewNote: buildUoiReviewNote(pair.final_score, pair.band),
        sortScore: pair.final_score,
      }
    })
}

export function buildPrimaryRoadMatchConflicts(input: {
  geoProjects: ProjectGeoResponse[]
  geoRoads: RoadGeoResponse[]
  projectsById: Map<string, ProjectResponse>
  roadAdjacency: RoadAdjacencyResponse[]
}): ProjectConflictOpportunity[] {
  const geoByProjectId = buildGeoProjectLookup(input.geoProjects)
  const roadLookup = buildRoadLookup(input.geoRoads)
  const adjacentRoads = buildAdjacentRoadSet(input.roadAdjacency)
  const opportunities: ProjectConflictOpportunity[] = []
  const seen = new Set<string>()

  const projectIds = input.geoProjects.map((project) => project.project_id)

  function considerPair(projectIdA: string, projectIdB: string, matchReason: string) {
    if (projectIdA === projectIdB) return
    const key = pairKey(projectIdA, projectIdB)
    if (seen.has(key)) return
    seen.add(key)

    const sideA = buildProjectSide(projectIdA, geoByProjectId, input.projectsById)
    const sideB = buildProjectSide(projectIdB, geoByProjectId, input.projectsById)
    const opA = input.projectsById.get(projectIdA)
    const opB = input.projectsById.get(projectIdB)

    const overlapping = datesOverlap(
      opA?.planned_start,
      opA?.planned_end,
      opB?.planned_start,
      opB?.planned_end,
    )

    const sameRoad = sideA.roadId && sideA.roadId === sideB.roadId
    const adjacent =
      sideA.roadId &&
      sideB.roadId &&
      sideA.roadId !== sideB.roadId &&
      (adjacentRoads.has(`${sideA.roadId}|${sideB.roadId}`) ||
        adjacentRoads.has(`${sideB.roadId}|${sideA.roadId}`))

    if (!sameRoad && !adjacent) return

    const bothUndated =
      !hasText(opA?.planned_start) &&
      !hasText(opA?.planned_end) &&
      !hasText(opB?.planned_start) &&
      !hasText(opB?.planned_end)

    if (overlapping) {
      // temporal overlap on same or adjacent road
    } else if (sameRoad && bothUndated) {
      // road-only primary match when dates missing
    } else {
      return
    }

    const { roadNameAr, roadContextAr } = buildRoadContext(
      sideA.roadId,
      sideB.roadId,
      roadLookup,
      adjacentRoads,
    )

    const whyItMatters = overlapping
      ? `${matchReason} — احتمال تكرار حفر أو تأثير مزدوج على الطريق`
      : `${matchReason} — تواريخ غير متوفرة؛ مطابقة أولية حسب الطريق فقط`

    opportunities.push({
      id: `primary-${projectIdA}-${projectIdB}`,
      source: 'primary_match',
      roadNameAr,
      roadContextAr,
      projectA: sideA,
      projectB: sideB,
      uoiScore: null,
      uoiBand: null,
      uoiBandAr: null,
      whyItMatters,
      reviewNote:
        'فرصة تنسيق للمراجعة — تستدعي الحالة مراجعة التوقيت ونطاقات التنفيذ بين الجهات ذات العلاقة',
      sortScore: overlapping ? 100 : 50,
    })
  }

  for (let i = 0; i < projectIds.length; i += 1) {
    for (let j = i + 1; j < projectIds.length; j += 1) {
      const geoA = geoByProjectId.get(projectIds[i])
      const geoB = geoByProjectId.get(projectIds[j])
      if (!geoA || !geoB) continue

      if (geoA.road_id === geoB.road_id) {
        considerPair(projectIds[i], projectIds[j], 'مشروعان على نفس الطريق')
        continue
      }

      const adjacent =
        adjacentRoads.has(`${geoA.road_id}|${geoB.road_id}`) ||
        adjacentRoads.has(`${geoB.road_id}|${geoA.road_id}`)

      if (adjacent) {
        considerPair(projectIds[i], projectIds[j], 'مشروعان على طرق مجاورة')
      }
    }
  }

  return opportunities.sort((a, b) => b.sortScore - a.sortScore)
}

export function buildConflictOpportunities(input: {
  uoiAvailable: boolean
  uoiPairs: UOIPairResult[]
  geoProjects: ProjectGeoResponse[]
  geoRoads: RoadGeoResponse[]
  projectsById: Map<string, ProjectResponse>
  roadAdjacency: RoadAdjacencyResponse[]
}): {
  opportunities: ProjectConflictOpportunity[]
  sourceLabel: string
  sourceMode: 'uoi' | 'primary_match'
} {
  if (input.uoiAvailable && input.uoiPairs.length > 0) {
    return {
      opportunities: buildUoiConflictOpportunities(input),
      sourceLabel: 'نتائج فرص التنسيق بين الجهات',
      sourceMode: 'uoi',
    }
  }

  return {
    opportunities: buildPrimaryRoadMatchConflicts(input),
    sourceLabel: 'مطابقة أولية حسب الطريق والتواريخ',
    sourceMode: 'primary_match',
  }
}
