import { describe, expect, it } from 'vitest'

import { DEFAULT_TOMTOM_VISUAL_LAYERS } from './mapDecision'

describe('municipal map overview defaults', () => {
  it('keeps live evidence overlays optional while coordination remains available', () => {
    expect(DEFAULT_TOMTOM_VISUAL_LAYERS).toEqual({
      traffic: false,
      incidents: false,
      allProjects: false,
      facilities: false,
      allRoads: false,
      coordination: true,
      impactZone: false,
    })
  })
})
