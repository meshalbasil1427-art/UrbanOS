/**
 * Source-aligned OSM road geometry via Polyline — MultiLineString components stay separate.
 */
import { Polyline } from '@vis.gl/react-google-maps'
import { useMemo, useState } from 'react'

import { roadGeometryPaths } from '../../lib/geoGeometry'
import { roadLineWeight, uriBandColor } from '../../lib/mapStyles'
import type { RoadGeoResponse, URIResult } from '../../types/api'

interface RoadLayerProps {
  roads: RoadGeoResponse[]
  uriByRoadId: Map<string, URIResult>
  visible: boolean
  selectedRoadId: string | null
  focusRoadId: string | null
  onSelect: (road: RoadGeoResponse) => void
  onHover?: (road: RoadGeoResponse | null) => void
}

export function RoadLayer({
  roads,
  uriByRoadId,
  visible,
  selectedRoadId,
  focusRoadId,
  onSelect,
  onHover,
}: RoadLayerProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const items = useMemo(() => {
    if (!visible) return []
    return roads.map((road) => {
      const paths = roadGeometryPaths(road.geometry)
      const uri = uriByRoadId.get(road.road_id)
      return { road, paths, uri }
    })
  }, [roads, uriByRoadId, visible])

  if (!visible) return null

  return (
    <>
      {items.map(({ road, paths, uri }) => {
        const isSelected = selectedRoadId === road.road_id
        const isFocused = focusRoadId != null && focusRoadId === road.road_id
        const isHovered = hoveredId === road.road_id
        const dimmed =
          (selectedRoadId != null || focusRoadId != null) &&
          !isSelected &&
          !isFocused
        const color = uriBandColor(uri?.band)
        const weight = roadLineWeight(isSelected || isFocused, isHovered)

        return paths.map((path, index) => (
          <Polyline
            key={`${road.road_id}-${index}`}
            path={path}
            strokeColor={color}
            strokeOpacity={dimmed ? 0.28 : isSelected || isFocused ? 0.98 : 0.82}
            strokeWeight={dimmed ? Math.max(3, weight - 3) : weight}
            zIndex={isSelected || isFocused ? 40 : isHovered ? 30 : 20}
            clickable
            onClick={() => onSelect(road)}
            onMouseOver={() => {
              setHoveredId(road.road_id)
              onHover?.(road)
            }}
            onMouseOut={() => {
              setHoveredId((current) => (current === road.road_id ? null : current))
              onHover?.(null)
            }}
          />
        ))
      })}
    </>
  )
}
