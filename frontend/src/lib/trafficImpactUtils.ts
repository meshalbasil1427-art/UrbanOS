import type {
  FacilityGeoResponse,
  ProjectGeoResponse,
  RoadAdjacencyResponse,
  RoadGeoResponse,
  TrafficRecordResponse,
  UIIResult,
} from '../types/api'

export interface SortedProjectImpact {
  projectId: string
  geo: ProjectGeoResponse
  uii: UIIResult | undefined
}

export interface ImpactedRoadContext {
  roadId: string
  role: 'linked' | 'affected' | 'adjacent'
}

export function sortProjectsByUiiImpact(
  geoProjects: ProjectGeoResponse[],
  uiiByProjectId: Map<string, UIIResult>,
): SortedProjectImpact[] {
  return geoProjects
    .map((geo) => ({
      projectId: geo.project_id,
      geo,
      uii: uiiByProjectId.get(geo.project_id),
    }))
    .sort((a, b) => {
      const scoreA = a.uii?.final_score ?? -1
      const scoreB = b.uii?.final_score ?? -1
      if (scoreB !== scoreA) return scoreB - scoreA
      return a.projectId.localeCompare(b.projectId)
    })
}

export function buildImpactedRoadContexts(input: {
  linkedRoadId: string
  affectedRoadIds: string[]
  roadAdjacency: RoadAdjacencyResponse[]
}): ImpactedRoadContext[] {
  const contexts: ImpactedRoadContext[] = []
  const seen = new Set<string>()

  function add(roadId: string, role: ImpactedRoadContext['role']) {
    if (!roadId || seen.has(roadId)) return
    seen.add(roadId)
    contexts.push({ roadId, role })
  }

  add(input.linkedRoadId, 'linked')
  for (const roadId of input.affectedRoadIds) {
    add(roadId, 'affected')
  }

  for (const link of input.roadAdjacency) {
    if (link.source_road_id === input.linkedRoadId) {
      add(link.target_road_id, 'adjacent')
    }
    if (link.target_road_id === input.linkedRoadId) {
      add(link.source_road_id, 'adjacent')
    }
  }

  return contexts
}

export function facilitiesOnRoads(
  facilities: FacilityGeoResponse[],
  roadIds: string[],
): FacilityGeoResponse[] {
  const roadSet = new Set(roadIds)
  return facilities.filter((facility) => roadSet.has(facility.road_id))
}

export function trafficRecordsForRoads(
  trafficByRoadId: Map<string, TrafficRecordResponse[]>,
  roadIds: string[],
): Map<string, TrafficRecordResponse[]> {
  const grouped = new Map<string, TrafficRecordResponse[]>()
  for (const roadId of roadIds) {
    const records = trafficByRoadId.get(roadId)
    if (records && records.length > 0) {
      grouped.set(roadId, records)
    }
  }
  return grouped
}

export function buildRoadLookup(roads: RoadGeoResponse[]): Map<string, RoadGeoResponse> {
  return new Map(roads.map((road) => [road.road_id, road]))
}

export function groupTrafficByRoadId(
  records: TrafficRecordResponse[],
): Map<string, TrafficRecordResponse[]> {
  const grouped = new Map<string, TrafficRecordResponse[]>()
  for (const record of records) {
    const list = grouped.get(record.road_id) ?? []
    list.push(record)
    grouped.set(record.road_id, list)
  }
  return grouped
}
