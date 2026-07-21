import {
  facilityNameLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
} from './displayLabels'
import type { CockpitUrlState } from './cockpitUrlState'
import type {
  GeoOverviewResponse,
  MapSelection,
  ProjectDecisionInsight,
  RoadDecisionInsight,
  UIIResult,
  UOIPairResult,
  URIResult,
} from '../types/api'
import type {
  CockpitCase,
  CockpitDecisionEvidence,
  CockpitEvidenceAvailability,
  CockpitGeographicContext,
  CockpitProvenance,
  CockpitScoreEvidence,
  CockpitTarget,
  ResolvedCockpitCase,
} from '../types/cockpitCase'
import type {
  LayerAvailabilityMap,
  LayerAvailabilityStatus,
} from '../types/dataAvailability'

interface FocusedDecision<T> {
  decision: T | null
  loading: boolean
  error: string | null
}

export interface CockpitResolutionInput {
  urlState: CockpitUrlState
  geo: GeoOverviewResponse | null
  geoLoading: boolean
  geoError: string | null
  layers: LayerAvailabilityMap
  uriByRoadId: Map<string, URIResult>
  uiiByProjectId: Map<string, UIIResult>
  modelReferenceDate: string | null
  roadDecision: FocusedDecision<RoadDecisionInsight>
  projectDecision: FocusedDecision<ProjectDecisionInsight>
  uoi: {
    pairs: UOIPairResult[]
    available: boolean
    loading: boolean
    error: string | null
  }
}

function targetFromUrl(state: CockpitUrlState): CockpitTarget | null {
  if (state.selection.kind === 'neutral') return null
  if (state.selection.kind === 'pair') {
    return { kind: 'coordination', projectIds: state.selection.projectIds }
  }
  return state.selection.entity
}

function evidenceAvailability(
  status: LayerAvailabilityStatus,
  hasValue: boolean,
): CockpitEvidenceAvailability {
  if (status === 'loading') return 'loading'
  if (status === 'unavailable') return 'error'
  return hasValue ? 'available' : 'unavailable'
}

function decisionEvidence<T extends RoadDecisionInsight | ProjectDecisionInsight>(
  focused: FocusedDecision<T>,
): CockpitDecisionEvidence {
  if (focused.loading || (!focused.decision && !focused.error)) {
    return { availability: 'loading', flags: [] }
  }
  if (focused.error) return { availability: 'error', flags: [] }
  if (!focused.decision) return { availability: 'unavailable', flags: [] }
  return {
    availability: 'available',
    primaryFlag: focused.decision.primary_flag,
    flags: focused.decision.flags,
  }
}

function provenance(metadata: {
  source_type: string
  accuracy_level: string
  geometry_source_note: string
}): CockpitProvenance[] {
  return [
    {
      sourceType: metadata.source_type,
      accuracyLevel: metadata.accuracy_level,
      note: metadata.geometry_source_note,
    },
  ]
}

function base(input: CockpitResolutionInput, geography: CockpitGeographicContext) {
  return {
    selection: { source: 'url' as const },
    geography,
    provenance: provenance(geography.metadata),
    model: {
      referenceDate: input.modelReferenceDate,
      isLive: false as const,
    },
    prototypeLimitations: [
      'حالة قرار للقراءة ضمن نموذج أولي وليست اعتمادًا تشغيليًا.',
    ],
  }
}

function resolvedStatus(value: ResolvedCockpitCase): CockpitCase {
  const values = Object.values(value.availability)
  return values.includes('loading') ||
    values.includes('error') ||
    (value.kind === 'coordination' &&
      value.availability.evidence === 'unavailable')
    ? { status: 'partial', value }
    : { status: 'ready', value }
}

function scoreEvidence(
  index: CockpitScoreEvidence['index'],
  availability: CockpitEvidenceAvailability,
  result:
    | Pick<URIResult, 'final_score' | 'band' | 'calculated_at'>
    | Pick<UIIResult, 'final_score' | 'band' | 'calculated_at'>
    | Pick<UOIPairResult, 'final_score' | 'band' | 'calculated_at'>
    | undefined,
  explanationNotes: string[] = [],
): CockpitScoreEvidence {
  return {
    index,
    availability,
    score: result?.final_score,
    band: result?.band,
    calculatedAt: result?.calculated_at,
    explanationNotes,
  }
}

export function resolveMapSelectionFromUrl(
  state: CockpitUrlState,
  geo: GeoOverviewResponse | null,
): MapSelection | null {
  if (!geo || state.selection.kind !== 'entity') return null
  const { kind, id } = state.selection.entity
  if (kind === 'road') {
    const road = geo.roads.find((item) => item.road_id === id)
    return road ? { type: 'road', road } : null
  }
  if (kind === 'project') {
    const project = geo.projects.find((item) => item.project_id === id)
    return project ? { type: 'project', project } : null
  }
  const facility = geo.facilities.find((item) => item.facility_id === id)
  return facility ? { type: 'facility', facility } : null
}

export function resolveCockpitCase(
  input: CockpitResolutionInput,
): CockpitCase {
  const target = targetFromUrl(input.urlState)
  if (!target) return { status: 'neutral' }
  if (!input.geo) {
    if (input.geoLoading) return { status: 'loading', target }
    return {
      status: 'error',
      target,
      message: input.geoError ?? 'تعذر تحميل البيانات اللازمة لحل الحالة.',
    }
  }

  if (target.kind === 'coordination') {
    const [firstId, secondId] = target.projectIds
    const first = input.geo.projects.find((item) => item.project_id === firstId)
    const second = input.geo.projects.find((item) => item.project_id === secondId)
    if (!first || !second) {
      return {
        status: 'unavailable',
        target,
        reason: 'تعذر العثور على أحد مشروعي حالة التنسيق المطلوبة.',
      }
    }
    const pair = input.uoi.pairs.find((item) => {
      const ids = [item.project_id_a, item.project_id_b].sort()
      return ids[0] === firstId && ids[1] === secondId
    })
    const uoiAvailability: CockpitEvidenceAvailability =
      input.uoi.loading || (!input.uoi.available && !input.uoi.error)
      ? 'loading'
      : input.uoi.error
        ? 'error'
        : input.uoi.available && pair
          ? 'available'
          : 'unavailable'
    const value: ResolvedCockpitCase = {
      kind: 'coordination',
      projectIds: target.projectIds,
      projectLabelsAr: [
        projectTypeLabelAr(first.project_type),
        projectTypeLabelAr(second.project_type),
      ],
      ...base(input, {
        metadata: first.metadata,
        geometryKind: 'relationship',
        relatedRoadIds: [...new Set([first.road_id, second.road_id])],
      }),
      evidence: {
        uoi: scoreEvidence(
          'UOI',
          uoiAvailability,
          pair,
          pair?.explanation_notes ?? [],
        ),
      },
      decision: { availability: 'unavailable', flags: [] },
      availability: {
        geography: 'available',
        evidence: uoiAvailability,
        decision: 'unavailable',
      },
    }
    return resolvedStatus(value)
  }

  if (target.kind === 'road') {
    const road = input.geo.roads.find((item) => item.road_id === target.id)
    if (!road) {
      return {
        status: 'unavailable',
        target,
        reason: 'الطريق المطلوب غير موجود في البيانات المحمّلة.',
      }
    }
    const uri = input.uriByRoadId.get(target.id)
    const uriAvailability = evidenceAvailability(input.layers.uri, Boolean(uri))
    const decision = decisionEvidence(input.roadDecision)
    const value: ResolvedCockpitCase = {
      kind: 'road',
      identity: {
        kind: 'road',
        id: target.id,
        primaryLabelAr: roadNameLabelAr(road.road_name),
        secondaryLabelAr: road.district ?? undefined,
      },
      ...base(input, {
        metadata: road.metadata,
        geometryKind: 'line',
        relatedRoadIds: [road.road_id],
      }),
      evidence: {
        uri: scoreEvidence(
          'URI',
          uriAvailability,
          uri,
          input.roadDecision.decision?.explanation_notes ?? [],
        ),
      },
      decision,
      availability: {
        geography: 'available',
        evidence: uriAvailability,
        decision: decision.availability,
      },
    }
    return resolvedStatus(value)
  }

  if (target.kind === 'project') {
    const project = input.geo.projects.find((item) => item.project_id === target.id)
    if (!project) {
      return {
        status: 'unavailable',
        target,
        reason: 'المشروع المطلوب غير موجود في البيانات المحمّلة.',
      }
    }
    const uii = input.uiiByProjectId.get(target.id)
    const uri = input.uriByRoadId.get(project.road_id)
    const uiiAvailability = evidenceAvailability(input.layers.uii, Boolean(uii))
    const uriAvailability = evidenceAvailability(input.layers.uri, Boolean(uri))
    const aggregateEvidence =
      uiiAvailability === 'error' || uriAvailability === 'error'
        ? 'error'
        : uiiAvailability === 'loading' || uriAvailability === 'loading'
          ? 'loading'
          : uiiAvailability === 'available'
            ? 'available'
            : 'unavailable'
    const decision = decisionEvidence(input.projectDecision)
    const value: ResolvedCockpitCase = {
      kind: 'project',
      identity: {
        kind: 'project',
        id: target.id,
        primaryLabelAr: projectTypeLabelAr(project.project_type),
        secondaryLabelAr: roadNameLabelAr(
          input.geo.roads.find((road) => road.road_id === project.road_id)
            ?.road_name,
        ),
      },
      ...base(input, {
        metadata: project.metadata,
        geometryKind: 'point',
        relatedRoadIds: [project.road_id],
      }),
      evidence: {
        uii: scoreEvidence(
          'UII',
          uiiAvailability,
          uii,
          input.projectDecision.decision?.explanation_notes ?? [],
        ),
        linkedRoadUri: scoreEvidence('URI', uriAvailability, uri),
      },
      decision,
      availability: {
        geography: 'available',
        evidence: aggregateEvidence,
        decision: decision.availability,
      },
    }
    return resolvedStatus(value)
  }

  const facility = input.geo.facilities.find(
    (item) => item.facility_id === target.id,
  )
  if (!facility) {
    return {
      status: 'unavailable',
      target,
      reason: 'المرفق المطلوب غير موجود في البيانات المحمّلة.',
    }
  }
  const value: ResolvedCockpitCase = {
    kind: 'facility',
    identity: {
      kind: 'facility',
      id: target.id,
      primaryLabelAr: facilityNameLabelAr(facility.facility_name),
      secondaryLabelAr: roadNameLabelAr(
        input.geo.roads.find((road) => road.road_id === facility.road_id)
          ?.road_name,
      ),
    },
    ...base(input, {
      metadata: facility.metadata,
      geometryKind: 'point',
      relatedRoadIds: [facility.road_id],
    }),
    evidence: {},
    decision: { availability: 'unavailable', flags: [] },
    availability: {
      geography: 'available',
      evidence: 'unavailable',
      decision: 'unavailable',
    },
  }
  return resolvedStatus(value)
}
