import { describe, expect, it } from 'vitest'

import { calculateProjectImpactZone } from './projectImpactZone'
import type { ProjectGeoResponse, RoadGeoResponse } from '../types/api'

const project: ProjectGeoResponse = {
  project_id: 'P900',
  road_id: 'R900',
  project_type: 'streetlight_upgrade',
  status: 'planned',
  priority: 'medium',
  location: { lat: 24.8, lng: 46.65 },
  metadata: { source_type: 'prototype', accuracy_level: 'approximate', geometry_source_note: 'test' },
}

const road: RoadGeoResponse = {
  road_id: 'R900',
  road_name: 'Test road',
  district: 'Test district',
  road_type: 'collector',
  geometry: { type: 'LineString', coordinates: [[46.64, 24.79], [46.66, 24.81]] },
  metadata: { source_type: 'prototype', accuracy_level: 'approximate', geometry_source_note: 'test' },
}

describe('calculateProjectImpactZone', () => {
  it('varies the radius using supported project factors', () => {
    const local = calculateProjectImpactZone({ project, road, districts: [], facilities: [], projects: [] })
    const major = calculateProjectImpactZone({
      project: { ...project, project_id: 'P901', project_type: 'road_widening' },
      road,
      uii: { project_id: 'P901', project_node_id: 'project:P901', affected_road_ids: ['R900'], final_score: 80, band: 'High', calculated_at: '2026-07-23' },
      uri: { road_id: 'R900', road_node_id: 'road:R900', final_score: 50, band: 'Poor', calculated_at: '2026-07-23' },
      districts: [], facilities: [], projects: [],
    })
    expect(major.extendedRadiusMeters).toBeGreaterThan(local.extendedRadiusMeters)
    expect(major.directRadiusMeters).toBeLessThan(major.highRadiusMeters)
    expect(major.highRadiusMeters).toBeLessThan(major.extendedRadiusMeters)
  })

  it('falls back to radial zones when road geometry is unavailable', () => {
    const result = calculateProjectImpactZone({ project, districts: [], facilities: [], projects: [] })
    expect(result.corridorBufferMeters).toBeNull()
    expect(Number.isFinite(result.extendedRadiusMeters)).toBe(true)
  })
})
