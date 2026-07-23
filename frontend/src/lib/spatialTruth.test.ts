import { describe, expect, it } from 'vitest'

import { assessRoadGeometry } from './spatialTruth'
import type { RoadGeoResponse } from '../types/api'

function road(overrides: Partial<RoadGeoResponse>): RoadGeoResponse {
  return {
    road_id: 'R-test',
    road_name: 'Test Road',
    district: 'Test District',
    road_type: 'collector',
    geometry: { type: 'LineString', coordinates: [[46.6, 24.8], [46.7, 24.9]] },
    metadata: {
      source_type: 'openstreetmap',
      accuracy_level: 'source_aligned',
      geometry_source_note: 'test',
    },
    ...overrides,
  }
}

describe('assessRoadGeometry', () => {
  it('keeps source-aligned geometry', () => {
    expect(assessRoadGeometry(road({}))).toMatchObject({ renderable: true, vertexCount: 2 })
  })

  it('hides approximate prototype corridors even when coordinates exist', () => {
    expect(assessRoadGeometry(road({
      metadata: {
        source_type: 'derived_prototype',
        accuracy_level: 'approximate',
        geometry_source_note: 'prototype',
      },
    })).renderable).toBe(false)
  })
})
