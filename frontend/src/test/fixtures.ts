import type {
  ComplaintResponse,
  FacilityResponse,
  GeoOverviewResponse,
  ProjectDecisionInsight,
  ProjectGeoResponse,
  ProjectResponse,
  RoadAdjacencyResponse,
  RoadDecisionInsight,
  RoadGeoResponse,
  RoadResponse,
  TrafficRecordResponse,
  UIIAllResponse,
  UOICandidatesResponse,
  UOIPairResult,
  URIAllResponse,
  FacilityGeoResponse,
  DistrictGeoResponse,
} from '../types/api'

const modelDate = '2025-06-15T00:00:00'

export const roadGeo: RoadGeoResponse = {
  road_id: 'R001',
  road_name: 'King Salman Road (North Section)',
  district: 'Al Narjis',
  road_type: 'arterial',
  geometry: {
    type: 'LineString',
    coordinates: [
      [46.64, 24.8],
      [46.65, 24.81],
    ],
  },
  metadata: {
    source_type: 'openstreetmap',
    accuracy_level: 'source_aligned',
    geometry_source_note: 'OSM-aligned prototype road geometry.',
  },
}

export const projectGeo: ProjectGeoResponse = {
  project_id: 'P010',
  road_id: 'R001',
  project_type: 'road_widening',
  status: 'in_progress',
  priority: 'critical',
  location: { lat: 24.805, lng: 46.645 },
  metadata: {
    source_type: 'derived_prototype',
    accuracy_level: 'approximate',
    geometry_source_note: 'Derived from the linked road.',
  },
}

export const filteredProjectGeo: ProjectGeoResponse = {
  project_id: 'P011',
  road_id: 'R001',
  project_type: 'fiber_installation',
  status: 'planned',
  priority: 'medium',
  location: { lat: 24.806, lng: 46.646 },
  metadata: projectGeo.metadata,
}

export const facilityGeo: FacilityGeoResponse = {
  facility_id: 'F001',
  road_id: 'R001',
  facility_name: 'مركز صحي تجريبي',
  facility_type: 'hospital',
  location: { lat: 24.804, lng: 46.644 },
  metadata: {
    source_type: 'derived_prototype',
    accuracy_level: 'approximate',
    geometry_source_note: 'Derived from the linked road.',
  },
}

export const districtGeo: DistrictGeoResponse = {
  district_name: 'Al Narjis',
  centroid: { lat: 24.81, lng: 46.64 },
  geometry: null,
  metadata: {
    source_type: 'openstreetmap',
    accuracy_level: 'source_aligned',
    geometry_source_note: 'OSM-aligned district geometry.',
  },
}

export const geoOverview: GeoOverviewResponse = {
  roads: [roadGeo],
  projects: [projectGeo, filteredProjectGeo],
  facilities: [facilityGeo],
  districts: [districtGeo],
  counts: { roads: 1, projects: 2, facilities: 1, districts: 1 },
  calculated_at: modelDate,
}

export const uriAll: URIAllResponse = {
  results: [
    {
      road_id: 'R001',
      road_node_id: 'road:R001',
      final_score: 48,
      band: 'Poor',
      calculated_at: modelDate,
    },
  ],
  count: 1,
  calculated_at: modelDate,
}

export const uiiAll: UIIAllResponse = {
  results: [
    {
      project_id: 'P010',
      project_node_id: 'project:P010',
      affected_road_ids: ['R001'],
      final_score: 71,
      band: 'Severe',
      calculated_at: modelDate,
    },
    {
      project_id: 'P011',
      project_node_id: 'project:P011',
      affected_road_ids: ['R001'],
      final_score: 44,
      band: 'Moderate',
      calculated_at: modelDate,
    },
  ],
  count: 2,
  calculated_at: modelDate,
}

export const projects: ProjectResponse[] = [
  {
    project_id: 'P010',
    road_id: 'R001',
    agency: 'Municipality',
    project_type: 'road_widening',
    planned_start: '2025-05-15',
    planned_end: '2025-12-31',
    priority: 'critical',
    status: 'in_progress',
    estimated_cost: 1_000_000,
  },
  {
    project_id: 'P011',
    road_id: 'R001',
    agency: 'Telecom',
    project_type: 'fiber_installation',
    planned_start: '2025-08-01',
    planned_end: '2025-09-01',
    priority: 'medium',
    status: 'planned',
    estimated_cost: 250_000,
  },
]

export const facilities: FacilityResponse[] = [
  {
    facility_id: 'F001',
    road_id: 'R001',
    facility_name: 'مركز صحي تجريبي',
    facility_type: 'hospital',
    distance_m: 120,
  },
]

export const roads: RoadResponse[] = [
  {
    road_id: 'R001',
    road_name: 'King Salman Road (North Section)',
    district: 'Al Narjis',
    length_km: 6.7,
    lanes: 4,
    surface_age_years: 3,
    last_maintenance: '2023-02-01',
    road_type: 'arterial',
  },
]

export const complaints: ComplaintResponse[] = [
  {
    complaint_id: 'C001',
    road_id: 'R001',
    date: '2025-01-06',
    category: 'flooding',
    severity: 'critical',
    status: 'under_review',
  },
]

export const roadAdjacency: RoadAdjacencyResponse[] = []

export const traffic: TrafficRecordResponse[] = [
  {
    road_id: 'R001',
    hour: 7,
    traffic_volume: 2800,
    average_speed: 24,
    congestion_level: 'high',
  },
]

export const roadDecision: RoadDecisionInsight = {
  road_id: 'R001',
  flags: [
    {
      flag_type: 'MonitoringPriorityFlag',
      triggered: true,
      explanation: 'Road reliability is below the review threshold.',
      source_index: 'URI',
      source_value: 48,
      threshold_used: 60,
      supporting_evidence: { connected_project_count: 2 },
    },
  ],
  primary_flag: 'MonitoringPriorityFlag',
  uri_score: 48,
  uri_band: 'Poor',
  connected_project_count: 2,
  explanation_notes: [],
  calculated_at: modelDate,
}

export const projectDecision: ProjectDecisionInsight = {
  project_id: 'P010',
  flags: [
    {
      flag_type: 'TrafficManagementReviewFlag',
      triggered: true,
      explanation: 'Project impact meets the traffic review threshold.',
      source_index: 'UII',
      source_value: 71,
      threshold_used: 70,
      supporting_evidence: {},
    },
  ],
  primary_flag: 'TrafficManagementReviewFlag',
  uii_score: 71,
  uii_band: 'Severe',
  affected_roads_summary: ['R001'],
  explanation_notes: [],
  calculated_at: modelDate,
}

export const uoiPair: UOIPairResult = {
  project_id_a: 'P010',
  project_id_b: 'P011',
  final_score: 79,
  band: 'Strong',
  breakdown: {
    spatial_proximity_score: 100,
    temporal_proximity_score: 80,
    shared_district_score: 100,
    combined_disruption_score: 60,
    fragility_overlap_score: 52,
    shared_facility_exposure_score: 20,
    project_type_compatibility_score: 50,
  },
  weighted_contributions: [],
  calculated_at: modelDate,
  explanation_notes: [],
}

export const uoiCandidates: UOICandidatesResponse = {
  project_id: 'P010',
  candidates: [uoiPair],
  count: 1,
  calculated_at: modelDate,
}
