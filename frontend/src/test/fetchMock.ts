import { vi } from 'vitest'

import {
  complaints,
  facilities,
  geoOverview,
  projectDecision,
  projects,
  roadAdjacency,
  roadDecision,
  roads,
  traffic,
  uiiAll,
  uoiCandidates,
  uoiPair,
  uriAll,
} from './fixtures'

interface MockHttpResponse {
  status: number
  body: unknown
}

export type ApiMockValue = unknown | Error | MockHttpResponse

const defaultResponses: Record<string, unknown> = {
  '/api/geo/overview': geoOverview,
  '/api/uri/all': uriAll,
  '/api/uii/all': uiiAll,
  '/api/projects': projects,
  '/api/facilities': facilities,
  '/api/complaints': complaints,
  '/api/roads': roads,
  '/api/road-adjacency': roadAdjacency,
  '/api/traffic': traffic,
  '/api/uoi/all': {
    results: [uoiPair],
    pairs_evaluated: 1,
    pairs_gated_out: 0,
    calculated_at: '2025-06-15T00:00:00',
  },
  '/api/uoi/pair': uoiPair,
  '/api/meta/model-context': {
    reference_date: '2025-06-15',
    context_type: 'prototype_model',
    is_live: false,
    data_profile: 'baseline',
    dataset_counts: { roads: 1, projects: 2, facilities: 1, districts: 1 },
  },
  '/api/decision/road/R001': roadDecision,
  '/api/decision/project/P010': projectDecision,
}

function isMockHttpResponse(value: unknown): value is MockHttpResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    'body' in value
  )
}

export function installApiMock(overrides: Record<string, ApiMockValue> = {}) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const rawUrl =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url
    const url = new URL(rawUrl, 'https://rased.local')
    const path = `${url.pathname}${url.search}`

    const candidatePath = path.startsWith('/api/uoi/project/')
      ? '/api/uoi/project/:id/candidates'
      : url.pathname === '/api/uoi/pair'
        ? '/api/uoi/pair'
        : url.pathname
    const value =
      overrides[path] ??
      overrides[candidatePath] ??
      defaultResponses[path] ??
      defaultResponses[candidatePath] ??
      (candidatePath === '/api/uoi/project/:id/candidates'
        ? uoiCandidates
        : { status: 404, body: { detail: 'Missing test route' } })

    if (value instanceof Error) throw value
    const response = isMockHttpResponse(value)
      ? value
      : { status: 200, body: value }

    return {
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      json: async () => response.body,
    } as Response
  })

  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}
