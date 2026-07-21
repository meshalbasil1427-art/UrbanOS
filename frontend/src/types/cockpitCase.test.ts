import { describe, expect, it } from 'vitest'

import { roadDecision, roadGeo } from '../test/fixtures'
import {
  cockpitCaseTarget,
  type CockpitCase,
  type RoadCockpitCase,
} from './cockpitCase'

const roadCase: RoadCockpitCase = {
  kind: 'road',
  identity: {
    kind: 'road',
    id: 'R001',
    primaryLabelAr: 'طريق الملك سلمان — القسم الشمالي',
  },
  selection: { source: 'url' },
  geography: {
    metadata: roadGeo.metadata,
    geometryKind: 'line',
    relatedRoadIds: [],
  },
  evidence: {
    uri: {
      index: 'URI',
      availability: 'available',
      score: 48,
      band: 'Poor',
      calculatedAt: '2025-06-15',
      explanationNotes: [],
    },
  },
  decision: {
    availability: 'available',
    primaryFlag: roadDecision.primary_flag,
    flags: roadDecision.flags,
  },
  provenance: [
    {
      sourceType: roadGeo.metadata.source_type,
      accuracyLevel: roadGeo.metadata.accuracy_level,
      note: roadGeo.metadata.geometry_source_note,
    },
  ],
  availability: {
    geography: 'available',
    evidence: 'available',
    decision: 'available',
  },
  model: { referenceDate: '2025-06-15', isLive: false },
  prototypeLimitations: ['ليست بيانات GIS بلدية رسمية.'],
}

describe('CockpitCase discriminated contract', () => {
  it('represents neutral, loading, partial, unavailable, and error states', () => {
    const states: CockpitCase[] = [
      { status: 'neutral' },
      { status: 'loading', target: { kind: 'project', id: 'P010' } },
      { status: 'partial', value: roadCase },
      {
        status: 'unavailable',
        target: { kind: 'facility', id: 'F001' },
        reason: 'Facility evidence unavailable',
      },
      {
        status: 'error',
        target: { kind: 'road', id: 'R001' },
        message: 'Road case failed',
      },
    ]

    expect(states.map((state) => state.status)).toEqual([
      'neutral',
      'loading',
      'partial',
      'unavailable',
      'error',
    ])
    expect(cockpitCaseTarget(states[0]!)).toBeNull()
    expect(cockpitCaseTarget(states[1]!)).toEqual({
      kind: 'project',
      id: 'P010',
    })
    expect(cockpitCaseTarget(states[2]!)).toEqual({
      kind: 'road',
      id: 'R001',
    })
  })

  it('keeps a coordination pair distinct from entity identity', () => {
    const state: CockpitCase = {
      status: 'loading',
      target: { kind: 'coordination', projectIds: ['P001', 'P002'] },
    }
    expect(cockpitCaseTarget(state)).toEqual({
      kind: 'coordination',
      projectIds: ['P001', 'P002'],
    })
  })
})
