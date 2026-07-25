import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { installApiMock } from '../test/fetchMock'
import {
  createLayerAvailability,
  summarizeDataAvailability,
} from '../types/dataAvailability'
import { useLazyUoiAll } from './useLazyUoiAll'
import { useMapData } from './useMapData'

describe('initial data availability', () => {
  it('distinguishes a partial analytical failure from a full connection', async () => {
    installApiMock({ '/api/uii/all': new Error('UII unavailable') })
    const { result } = renderHook(() => useMapData())

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.geo).not.toBeNull()
    expect(result.current.uriByRoadId.get('R001')?.final_score).toBe(48)
    expect(result.current.uiiByProjectId.size).toBe(0)
    expect(result.current.availability.overall).toBe('partial')
    expect(result.current.availability.layers.geo).toBe('available')
    expect(result.current.availability.layers.uri).toBe('available')
    expect(result.current.availability.layers.uii).toBe('unavailable')
    expect(result.current.availability.unavailableLayers).toContain('uii')
  })

  it('marks successful empty responses as available rather than missing', async () => {
    installApiMock({
      '/api/geo/overview': {
        roads: [],
        projects: [],
        facilities: [],
        districts: [],
        counts: {},
        calculated_at: '2025-06-15',
      },
      '/api/uri/all': { results: [], count: 0, calculated_at: '2025-06-15' },
      '/api/uii/all': { results: [], count: 0, calculated_at: '2025-06-15' },
      '/api/projects': [],
      '/api/facilities': [],
      '/api/complaints': [],
      '/api/roads': [],
      '/api/road-adjacency': [],
      '/api/traffic': [],
    })
    const { result } = renderHook(() => useMapData())

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.availability.overall).toBe('available')
    expect(result.current.roadsAvailable).toBe(true)
    expect(result.current.complaintsAvailable).toBe(true)
    expect(result.current.trafficAvailable).toBe(true)
  })

  it('represents an all-layer failure as unavailable', async () => {
    const failed = new Error('service unavailable')
    installApiMock({
      '/api/geo/overview': failed,
      '/api/uri/all': failed,
      '/api/uii/all': failed,
      '/api/projects': failed,
      '/api/facilities': failed,
      '/api/complaints': failed,
      '/api/roads': failed,
      '/api/road-adjacency': failed,
      '/api/traffic': failed,
    })
    const { result } = renderHook(() => useMapData())

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.availability.overall).toBe('unavailable')
    expect(result.current.geo).toBeNull()
  })

  it('keeps UOI availability explicit when its lazy request fails', async () => {
    installApiMock({ '/api/uoi/all': new Error('UOI unavailable') })
    const { result } = renderHook(() => useLazyUoiAll(true))

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.available).toBe(false)
    expect(result.current.pairs).toEqual([])
    expect(result.current.error).toBe(
      'تعذر الاتصال بخدمة منصة راصد. تحقق من تشغيل الخدمة ثم أعد المحاولة.',
    )
  })
})

describe('model context reload', () => {
  it('retries model-context on reload after an initial failure, with no duplicate initial request', async () => {
    const fetchMock = installApiMock({
      '/api/meta/model-context': new Error('model context unavailable'),
    })
    const { result } = renderHook(() => useMapData())

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.modelContext).toBeNull()
    expect(result.current.modelContextError).not.toBeNull()

    const modelContextCallsBeforeReload = fetchMock.mock.calls.filter(([input]) =>
      String(input).includes('/api/meta/model-context'),
    ).length
    expect(modelContextCallsBeforeReload).toBe(1)

    installApiMock({
      '/api/meta/model-context': {
        reference_date: '2025-06-15',
        context_type: 'prototype_model',
        is_live: false,
        data_profile: 'extended_demo',
        dataset_counts: { roads: 20, projects: 55, facilities: 36, districts: 12 },
      },
    })
    result.current.reload()

    await waitFor(() =>
      expect(result.current.modelContext?.data_profile).toBe('extended_demo'),
    )
    expect(result.current.modelContextError).toBeNull()
  })
})

describe('availability summarizer', () => {
  it('does not report connected when only geography has succeeded', () => {
    const layers = createLayerAvailability()
    layers.geo = 'available'
    expect(summarizeDataAvailability(layers).overall).toBe('partial')
  })
})
