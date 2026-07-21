import type { DecisionFlag, GeoMetadata } from './api'

export type CockpitEntityKind = 'road' | 'project' | 'facility' | 'district'
export type CockpitProjectPair = readonly [string, string]
export type CockpitScoreIndex = 'URI' | 'UII' | 'UOI'
export type CockpitEvidenceAvailability =
  | 'loading'
  | 'available'
  | 'unavailable'
  | 'error'

export interface CockpitEntityTarget {
  kind: CockpitEntityKind
  id: string
}

export interface CockpitPairTarget {
  kind: 'coordination'
  projectIds: CockpitProjectPair
}

export type CockpitTarget = CockpitEntityTarget | CockpitPairTarget

export interface CockpitEntityIdentity<K extends CockpitEntityKind> {
  kind: K
  id: string
  primaryLabelAr: string
  secondaryLabelAr?: string
}

export interface CockpitSelectionContext {
  source: 'map' | 'search' | 'queue' | 'url'
}

export interface CockpitGeographicContext {
  metadata: GeoMetadata
  geometryKind: 'line' | 'point' | 'polygon' | 'relationship'
  relatedRoadIds: string[]
}

export interface CockpitScoreEvidence {
  index: CockpitScoreIndex
  availability: CockpitEvidenceAvailability
  score?: number
  band?: string
  calculatedAt?: string
  explanationNotes: string[]
}

export interface CockpitDecisionEvidence {
  availability: CockpitEvidenceAvailability
  primaryFlag?: string
  flags: DecisionFlag[]
}

export interface CockpitProvenance {
  sourceType: string
  accuracyLevel: string
  note: string
}

export interface CockpitModelContext {
  referenceDate: string | null
  isLive: false
}

export interface CockpitCaseAvailability {
  geography: CockpitEvidenceAvailability
  evidence: CockpitEvidenceAvailability
  decision: CockpitEvidenceAvailability
}

interface ResolvedCaseBase {
  selection: CockpitSelectionContext
  geography: CockpitGeographicContext
  decision: CockpitDecisionEvidence
  provenance: CockpitProvenance[]
  availability: CockpitCaseAvailability
  model: CockpitModelContext
  prototypeLimitations: string[]
}

export interface RoadCockpitCase extends ResolvedCaseBase {
  kind: 'road'
  identity: CockpitEntityIdentity<'road'>
  evidence: {
    uri?: CockpitScoreEvidence
  }
}

export interface ProjectCockpitCase extends ResolvedCaseBase {
  kind: 'project'
  identity: CockpitEntityIdentity<'project'>
  evidence: {
    uii?: CockpitScoreEvidence
    linkedRoadUri?: CockpitScoreEvidence
  }
}

export interface FacilityCockpitCase extends ResolvedCaseBase {
  kind: 'facility'
  identity: CockpitEntityIdentity<'facility'>
  evidence: Record<string, never>
}

export interface DistrictCockpitCase extends ResolvedCaseBase {
  kind: 'district'
  identity: CockpitEntityIdentity<'district'>
  evidence: Record<string, never>
}

export interface CoordinationCockpitCase extends ResolvedCaseBase {
  kind: 'coordination'
  projectIds: CockpitProjectPair
  projectLabelsAr: readonly [string, string]
  evidence: {
    uoi?: CockpitScoreEvidence
  }
}

export type ResolvedCockpitCase =
  | RoadCockpitCase
  | ProjectCockpitCase
  | FacilityCockpitCase
  | DistrictCockpitCase
  | CoordinationCockpitCase

export type CockpitCase =
  | { status: 'neutral' }
  | { status: 'loading'; target: CockpitTarget }
  | { status: 'ready'; value: ResolvedCockpitCase }
  | { status: 'partial'; value: ResolvedCockpitCase }
  | { status: 'unavailable'; target: CockpitTarget; reason: string }
  | { status: 'error'; target: CockpitTarget; message: string }

export function cockpitCaseTarget(state: CockpitCase): CockpitTarget | null {
  if (state.status === 'neutral') return null
  if (
    state.status === 'loading' ||
    state.status === 'unavailable' ||
    state.status === 'error'
  ) {
    return state.target
  }
  if (state.value.kind === 'coordination') {
    return { kind: 'coordination', projectIds: state.value.projectIds }
  }
  return { kind: state.value.kind, id: state.value.identity.id }
}
