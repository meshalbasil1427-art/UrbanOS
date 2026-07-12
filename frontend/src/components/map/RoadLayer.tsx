/**
 * Synthetic road polylines are intentionally not rendered.
 * Road selection happens via the Arabic road list in MapEvidenceView.
 * Keeping this module avoids breaking imports while preventing trust-damaging geometry.
 */
import type { RoadGeoResponse, URIResult } from '../../types/api'

interface RoadLayerProps {
  roads: RoadGeoResponse[]
  uriByRoadId: Map<string, URIResult>
  visible: boolean
  selectedRoadId: string | null
  onSelect: (road: RoadGeoResponse) => void
}

export function RoadLayer(_props: RoadLayerProps) {
  return null
}
