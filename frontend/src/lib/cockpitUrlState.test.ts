import { describe, expect, it } from 'vitest'

import {
  parseCockpitUrl,
  serializeCockpitUrl,
  type CockpitUrlState,
} from './cockpitUrlState'

describe('cockpit URL contract', () => {
  it.each([
    ['road:R001', 'road', 'R001'],
    ['project:p010', 'project', 'P010'],
    ['facility:F001', 'facility', 'F001'],
  ] as const)('parses a valid %s entity', (value, kind, id) => {
    const result = parseCockpitUrl(`/cockpit?entity=${value}`)
    expect(result.issues).toEqual([])
    expect(result.state.selection).toEqual({
      kind: 'entity',
      entity: { kind, id },
    })
  })

  it('normalizes coordination pairs and gives a valid pair precedence', () => {
    const result = parseCockpitUrl(
      '/cockpit?entity=road:R001&pair=P010,P001',
    )
    expect(result.state.selection).toEqual({
      kind: 'pair',
      projectIds: ['P001', 'P010'],
    })
    expect(result.issues).toContain('entity_ignored_for_pair')
  })

  it.each([
    '/cockpit?entity=road:1',
    '/cockpit?entity=district:D001',
    '/cockpit?pair=P001,P001',
    '/cockpit?pair=R001,P002',
  ])('ignores malformed target state without throwing: %s', (url) => {
    const result = parseCockpitUrl(url)
    expect(result.state.selection).toEqual({ kind: 'neutral' })
    expect(result.issues.length).toBeGreaterThan(0)
  })

  it('falls back to a valid entity when the supplied pair is malformed', () => {
    const result = parseCockpitUrl(
      '/cockpit?entity=project:P010&pair=P010,P010',
    )
    expect(result.state.selection).toEqual({
      kind: 'entity',
      entity: { kind: 'project', id: 'P010' },
    })
    expect(result.issues).toContain('invalid_pair')
  })

  it('parses supported layers, filters, and evidence tabs', () => {
    const result = parseCockpitUrl(
      '/cockpit?layers=projects,roads,traffic&status=planned&type=road_widening&agency=Municipality&uii=Severe&district=Al+Narjis&q=King+Salman&tab=evidence',
    )
    expect(result.state.layers).toEqual(['roads', 'projects'])
    expect(result.issues).toContain('invalid_layer:traffic')
    expect(result.state.filters).toEqual({
      status: 'planned',
      projectType: 'road_widening',
      agency: 'Municipality',
      uiiBand: 'Severe',
      district: 'Al Narjis',
      query: 'King Salman',
    })
    expect(result.state.evidenceTab).toBe('evidence')
  })

  it('treats the legacy root as a neutral cockpit entry', () => {
    expect(parseCockpitUrl('/').state.selection).toEqual({ kind: 'neutral' })
  })

  it('round-trips the URL-backed judge presentation mode', () => {
    const parsed = parseCockpitUrl('/cockpit?entity=road:R003&mode=judge')
    expect(parsed.state.presentationMode).toBe('judge')
    expect(serializeCockpitUrl(parsed.state)).toBe(
      '/cockpit?entity=road:R003&mode=judge',
    )
  })

  it('serializes in a stable, readable, shareable order', () => {
    const state: CockpitUrlState = {
      selection: { kind: 'pair', projectIds: ['P010', 'P001'] },
      layers: ['facilities', 'roads'],
      filters: {
        status: 'planned',
        district: 'Al Narjis',
      },
      evidenceTab: 'relationships',
    }
    expect(serializeCockpitUrl(state)).toBe(
      '/cockpit?pair=P001,P010&layers=roads,facilities&status=planned&district=Al+Narjis&tab=relationships',
    )
  })

  it('round-trips browser history URLs without storing camera state in the query', () => {
    const href =
      '/cockpit?entity=road:R001&layers=roads,projects&q=Salman&tab=history'
    window.history.pushState(
      { camera: { lat: 24.8, lng: 46.6, zoom: 13 } },
      '',
      href,
    )
    const parsed = parseCockpitUrl(window.location.href)
    expect(serializeCockpitUrl(parsed.state)).toBe(href)
    expect(window.history.state.camera.zoom).toBe(13)
    expect(serializeCockpitUrl(parsed.state)).not.toContain('camera')
  })

  it('does not serialize state that the parser would reject', () => {
    const state: CockpitUrlState = {
      selection: { kind: 'pair', projectIds: ['P001', 'P001'] },
      layers: null,
      filters: {
        status: 'not a token',
        query: `unsafe${String.fromCharCode(7)}query`,
      },
      evidenceTab: 'summary',
    }

    const href = serializeCockpitUrl(state)
    expect(href).toBe('/cockpit')
    expect(parseCockpitUrl(href).state.selection).toEqual({ kind: 'neutral' })
  })

  it('reports unknown parameters and drops them from canonical output', () => {
    const parsed = parseCockpitUrl('/cockpit?entity=road:R001&debug=true')
    expect(parsed.issues).toContain('unknown_parameter:debug')
    expect(serializeCockpitUrl(parsed.state)).toBe(
      '/cockpit?entity=road:R001',
    )
  })
})
