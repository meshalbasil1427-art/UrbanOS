export interface GeoMetadata {
  source_type: string
  accuracy_level: string
  geometry_source_note: string
}

export interface GeoPoint {
  lat: number
  lng: number
}

export interface GeoLineString {
  type: string
  coordinates: number[][]
}

export interface GeoMultiLineString {
  type: string
  coordinates: number[][][]
}

export interface RoadGeoResponse {
  road_id: string
  road_name: string | null
  district: string | null
  road_type: string | null
  geometry: GeoLineString | GeoMultiLineString
  metadata: GeoMetadata
}

export interface ProjectGeoResponse {
  project_id: string
  road_id: string
  project_type: string | null
  status: string | null
  priority: string | null
  location: GeoPoint
  metadata: GeoMetadata
}

export interface FacilityGeoResponse {
  facility_id: string
  road_id: string
  facility_name: string | null
  facility_type: string | null
  location: GeoPoint
  metadata: GeoMetadata
}

export interface DistrictGeoResponse {
  district_name: string
  centroid: GeoPoint
  geometry?: {
    type: string
    coordinates: unknown
  } | null
  metadata: GeoMetadata
}

export interface GeoOverviewResponse {
  roads: RoadGeoResponse[]
  projects: ProjectGeoResponse[]
  facilities: FacilityGeoResponse[]
  districts: DistrictGeoResponse[]
  counts: Record<string, number>
  calculated_at: string
}

export interface URIResult {
  road_id: string
  road_node_id: string
  final_score: number
  band: string
  calculated_at: string
}

export interface URIAllResponse {
  results: URIResult[]
  count: number
  calculated_at: string
}

export interface UIIResult {
  project_id: string
  project_node_id: string
  affected_road_ids: string[]
  final_score: number
  band: string
  calculated_at: string
}

export interface UIIAllResponse {
  results: UIIResult[]
  count: number
  calculated_at: string
}

export interface UOISubScoreBreakdown {
  spatial_proximity_score: number
  temporal_proximity_score: number
  shared_district_score: number
  combined_disruption_score: number
  fragility_overlap_score: number
  shared_facility_exposure_score: number
  project_type_compatibility_score: number
}

export interface UOIWeightedContribution {
  component: string
  weight: number
  sub_score: number
  weighted_points: number
}

export interface UOIPairResult {
  project_id_a: string
  project_id_b: string
  final_score: number
  band: string
  breakdown: UOISubScoreBreakdown
  weighted_contributions: UOIWeightedContribution[]
  calculated_at: string
  explanation_notes: string[]
}

export interface UOICandidatesResponse {
  project_id: string
  candidates: UOIPairResult[]
  count: number
  calculated_at: string
}

export interface UOIAllResponse {
  results: UOIPairResult[]
  pairs_evaluated: number
  pairs_gated_out: number
  calculated_at: string
}

export interface RoadAdjacencyResponse {
  source_road_id: string
  target_road_id: string
  connection_type: string
  distance_m: number
}

export interface ProjectResponse {
  project_id: string
  road_id: string
  agency: string
  project_type: string
  planned_start: string
  planned_end: string
  priority: string
  status: string
  estimated_cost: number
}

export interface ComplaintResponse {
  complaint_id: string
  road_id: string
  date: string
  category: string
  severity: string
  status: string
}

export interface RoadResponse {
  road_id: string
  road_name: string
  district: string
  length_km: number
  lanes: number
  surface_age_years: number
  last_maintenance: string
  road_type: string
}

export interface FacilityResponse {
  facility_id: string
  road_id: string
  facility_name: string
  facility_type: string
  distance_m: number
}

export interface TrafficRecordResponse {
  road_id: string
  hour: number
  traffic_volume: number
  average_speed: number
  congestion_level: string
}

export interface DecisionFlag {
  flag_type: string
  triggered: boolean
  explanation: string
  source_index: string | null
  source_value: number | null
  threshold_used: number | null
  supporting_evidence: Record<string, unknown>
}

export interface RoadDecisionInsight {
  road_id: string
  flags: DecisionFlag[]
  primary_flag: string
  uri_score: number
  uri_band: string
  connected_project_count: number
  explanation_notes: string[]
  calculated_at: string
}

export interface ProjectDecisionInsight {
  project_id: string
  flags: DecisionFlag[]
  primary_flag: string
  uii_score: number
  uii_band: string
  affected_roads_summary: string[]
  explanation_notes: string[]
  calculated_at: string
}

export type SelectionType = 'road' | 'project' | 'facility' | 'district'

export interface RoadSelection {
  type: 'road'
  road: RoadGeoResponse
}

export interface ProjectSelection {
  type: 'project'
  project: ProjectGeoResponse
}

export interface FacilitySelection {
  type: 'facility'
  facility: FacilityGeoResponse
}

export interface DistrictSelection {
  type: 'district'
  district: DistrictGeoResponse
}

export type MapSelection =
  | RoadSelection
  | ProjectSelection
  | FacilitySelection
  | DistrictSelection

export interface ModelContextDatasetCounts {
  roads: number
  projects: number
  facilities: number
  districts: number
}

export interface ModelContextResponse {
  reference_date: string
  context_type: 'prototype_model'
  is_live: boolean
  data_profile: 'baseline' | 'extended_demo'
  dataset_counts: ModelContextDatasetCounts
}
