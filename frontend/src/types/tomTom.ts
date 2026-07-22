import type { GeoPoint } from './api'

export interface LiveTrafficEvidence {
  currentSpeedKph: number
  freeFlowSpeedKph: number
  currentTravelTimeSeconds: number
  freeFlowTravelTimeSeconds: number
  delaySeconds: number
  delayPercent: number
  confidence: number
  roadClosure: boolean
  functionalRoadClass: string
  observedAt: string
  source: 'TomTom Traffic Flow Segment Data v4'
  coordinate: GeoPoint
}

export interface LiveTrafficIncident {
  id: string
  category: string
  categoryAr: string
  descriptionAr: string
  delaySeconds: number | null
  magnitude: number | null
  coordinates: GeoPoint[]
  directRelevance: boolean
  relevanceReasonAr: string
  distanceMeters: number | null
}

export interface AlternativeRoute {
  id: string
  distanceMeters: number
  travelTimeSeconds: number
  trafficDelaySeconds: number
  geometry: GeoPoint[]
  isPrimary: boolean
  source: 'TomTom Orbis Routing v2'
}

export type EvidenceStatus = 'idle' | 'loading' | 'fresh' | 'stale' | 'error'

export interface TomTomEvidenceState {
  status: EvidenceStatus
  traffic: LiveTrafficEvidence | null
  incidents: LiveTrafficIncident[]
  routes: AlternativeRoute[]
  error: string | null
  refreshedAt: string | null
}
