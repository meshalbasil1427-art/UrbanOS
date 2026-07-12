import type { RoadGeoResponse, URIResult } from '../types/api'

export function sortRoadsByUriWeakness(
  roads: RoadGeoResponse[],
  uriByRoadId: Map<string, URIResult>,
): RoadGeoResponse[] {
  return [...roads].sort((a, b) => {
    const uriA = uriByRoadId.get(a.road_id)
    const uriB = uriByRoadId.get(b.road_id)

    if (uriA && uriB) {
      return uriA.final_score - uriB.final_score
    }
    if (uriA && !uriB) return -1
    if (!uriA && uriB) return 1
    return a.road_id.localeCompare(b.road_id)
  })
}
