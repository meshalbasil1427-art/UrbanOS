import { describe, expect, it } from 'vitest'

import { roadEvidenceAnchors } from './tomTomClient'
import type { RoadGeoResponse } from '../types/api'

const multiSegmentRoad: RoadGeoResponse = {
  road_id: 'R-test',
  road_name: 'Test road',
  district: 'Test district',
  road_type: 'collector',
  geometry: {
    type: 'MultiLineString',
    coordinates: [
      [[46.6, 24.8], [46.61, 24.81], [46.62, 24.82]],
      [[46.9, 24.9], [46.91, 24.91]],
    ],
  },
  metadata: {
    source_type: 'prototype',
    accuracy_level: 'approximate',
    geometry_source_note: 'test',
  },
}

describe('TomTom selected-road anchors', () => {
  it('uses endpoints from one contiguous road component', () => {
    const anchors = roadEvidenceAnchors(multiSegmentRoad)
    expect(anchors?.start).toEqual({ lng: 46.6, lat: 24.8 })
    expect(anchors?.end).toEqual({ lng: 46.62, lat: 24.82 })
    expect(anchors?.midpoint).toEqual({ lng: 46.61, lat: 24.81 })
    const bounds = anchors?.bbox.split(',').map(Number)
    expect(bounds).toHaveLength(4)
    expect(bounds?.[0]).toBeCloseTo(46.596)
    expect(bounds?.[3]).toBeCloseTo(24.824)
  })

  it('does not invent anchors for incomplete geometry', () => {
    const road = {
      ...multiSegmentRoad,
      geometry: { type: 'LineString', coordinates: [[46.6, 24.8]] },
    }
    expect(roadEvidenceAnchors(road)).toBeNull()
  })
})
