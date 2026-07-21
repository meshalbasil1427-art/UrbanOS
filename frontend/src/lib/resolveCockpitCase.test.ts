import { describe, expect, it } from 'vitest'

import {
  geoOverview,
  projectDecision,
  roadDecision,
  uiiAll,
  uoiPair,
  uriAll,
} from '../test/fixtures'
import { createLayerAvailability } from '../types/dataAvailability'
import { parseCockpitUrl } from './cockpitUrlState'
import {
  resolveCockpitCase,
  type CockpitResolutionInput,
} from './resolveCockpitCase'

function availableLayers() {
  const layers = createLayerAvailability()
  for (const key of Object.keys(layers) as Array<keyof typeof layers>) {
    layers[key] = 'available'
  }
  return layers
}

function resolutionInput(
  href: string,
  overrides: Partial<CockpitResolutionInput> = {},
): CockpitResolutionInput {
  return {
    urlState: parseCockpitUrl(href).state,
    geo: geoOverview,
    geoLoading: false,
    geoError: null,
    layers: availableLayers(),
    uriByRoadId: new Map(
      uriAll.results.map((item) => [item.road_id, item]),
    ),
    uiiByProjectId: new Map(
      uiiAll.results.map((item) => [item.project_id, item]),
    ),
    modelReferenceDate: '2025-06-15',
    roadDecision: { decision: roadDecision, loading: false, error: null },
    projectDecision: {
      decision: projectDecision,
      loading: false,
      error: null,
    },
    uoi: {
      pairs: [uoiPair],
      available: true,
      loading: false,
      error: null,
    },
    ...overrides,
  }
}

describe('resolveCockpitCase', () => {
  it('keeps a requested target loading until geography is available', () => {
    const state = resolveCockpitCase(
      resolutionInput('/cockpit?entity=road:R001', {
        geo: null,
        geoLoading: true,
      }),
    )

    expect(state).toEqual({
      status: 'loading',
      target: { kind: 'road', id: 'R001' },
    })
  })

  it('resolves complete road evidence without choosing a fallback', () => {
    const state = resolveCockpitCase(
      resolutionInput('/cockpit?entity=road:R001'),
    )

    expect(state.status).toBe('ready')
    if (state.status !== 'ready') return
    expect(state.value.kind).toBe('road')
    expect(state.value.selection.source).toBe('url')
  })

  it('returns unavailable for a syntactically valid unknown entity', () => {
    const state = resolveCockpitCase(
      resolutionInput('/cockpit?entity=facility:F999'),
    )

    expect(state.status).toBe('unavailable')
    if (state.status !== 'unavailable') return
    expect(state.target).toEqual({ kind: 'facility', id: 'F999' })
  })

  it('preserves a valid project as partial when analytical evidence fails', () => {
    const layers = availableLayers()
    layers.uii = 'unavailable'
    const state = resolveCockpitCase(
      resolutionInput('/cockpit?entity=project:P010', {
        layers,
        uiiByProjectId: new Map(),
      }),
    )

    expect(state.status).toBe('partial')
    if (state.status !== 'partial') return
    expect(state.value.kind).toBe('project')
  })

  it('resolves the canonical coordination pair and exact UOI evidence', () => {
    const state = resolveCockpitCase(
      resolutionInput('/cockpit?pair=P010,P011'),
    )

    expect(state.status).toBe('ready')
    if (state.status !== 'ready') return
    expect(state.value.kind).toBe('coordination')
    if (state.value.kind !== 'coordination') return
    expect(state.value.evidence.uoi?.score).toBe(uoiPair.final_score)
  })

  it('marks a pair unavailable when one project ID is unknown', () => {
    const state = resolveCockpitCase(
      resolutionInput('/cockpit?pair=P010,P999'),
    )

    expect(state.status).toBe('unavailable')
    if (state.status !== 'unavailable') return
    expect(state.target).toEqual({
      kind: 'coordination',
      projectIds: ['P010', 'P999'],
    })
  })

  it('uses an error state when geography cannot resolve the URL', () => {
    const state = resolveCockpitCase(
      resolutionInput('/cockpit?entity=project:P010', {
        geo: null,
        geoLoading: false,
        geoError: 'geo unavailable',
      }),
    )

    expect(state).toEqual({
      status: 'error',
      target: { kind: 'project', id: 'P010' },
      message: 'geo unavailable',
    })
  })
})
