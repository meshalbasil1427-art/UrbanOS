import type { GeoPoint } from './api'

export type MunicipalMapMode =
  | 'overview'
  | 'selected-road'
  | 'selected-project'
  | 'coordination'
  | 'alternative-route'
  | 'resident-communication'

export interface TomTomVisualLayerState {
  traffic: boolean
  incidents: boolean
  allProjects: boolean
  facilities: boolean
  allRoads: boolean
  coordination: boolean
  impactZone: boolean
}

export const DEFAULT_TOMTOM_VISUAL_LAYERS: TomTomVisualLayerState = {
  traffic: false,
  incidents: false,
  allProjects: false,
  facilities: false,
  allRoads: false,
  coordination: true,
  impactZone: false,
}

export interface ProjectImpactFactor {
  key: string
  arabicLabel: string
  effect: 'increase' | 'decrease' | 'neutral'
  explanation: string
}

export interface ProjectImpactZone {
  projectId: string
  center: GeoPoint
  directRadiusMeters: number
  highRadiusMeters: number
  extendedRadiusMeters: number
  corridorBufferMeters: number | null
  classification: 'low' | 'moderate' | 'high' | 'severe'
  contributingFactors: ProjectImpactFactor[]
  affectedDistrictIds: string[]
  affectedFacilityIds: string[]
  affectedRoadIds: string[]
  relatedProjectIds: string[]
  isPrototypeEstimate: true
}
