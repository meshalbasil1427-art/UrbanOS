/**
 * Source-aligned OSM road geometry — MultiLineString components stay separate.
 */
import { Polyline } from '@vis.gl/react-google-maps'
import { Fragment, useMemo, useState } from 'react'

import { roadGeometryPaths } from '../../lib/geoGeometry'
import { renderableRoads } from '../../lib/spatialTruth'
import {
  isPriorityUriBand,
  roadLineWeight,
  roadStrokeColor,
  URI_BAND_COLORS,
} from '../../lib/mapStyles'
import type { RoadGeoResponse, URIResult } from '../../types/api'

interface RoadLayerProps {
  roads: RoadGeoResponse[]
  uriByRoadId: Map<string, URIResult>
  visible: boolean
  selectedRoadId: string | null
  focusRoadId: string | null
  emphasizedRoadIds?: Set<string> | null
  onSelect: (road: RoadGeoResponse) => void
  onHover?: (road: RoadGeoResponse | null) => void
}

export function RoadLayer({
  roads,
  uriByRoadId,
  visible,
  selectedRoadId,
  focusRoadId,
  emphasizedRoadIds = null,
  onSelect,
  onHover,
}: RoadLayerProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const items = useMemo(() => {
    if (!visible) return []
    return renderableRoads(roads).map((road) => {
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
        const isEmphasized = emphasizedRoadIds?.has(road.road_id) ?? false
        const active = isSelected || isFocused || isEmphasized
        const isHovered = hoveredId === road.road_id
        const dimmed =
          (selectedRoadId != null || focusRoadId != null || emphasizedRoadIds != null) && !active
        const color = roadStrokeColor(active, isHovered)
        const weight = roadLineWeight(active, isHovered)
        const priorityAccent =
          uri && isPriorityUriBand(uri.band)
            ? (URI_BAND_COLORS[uri.band] ?? null)
            : null

        return paths.map((path, index) => (
          <Fragment key={`${road.road_id}-${index}`}>
            {priorityAccent && !active ? (
              <Polyline
                path={path}
                strokeColor={priorityAccent}
                strokeOpacity={dimmed ? 0.15 : 0.45}
                strokeWeight={Math.max(2, weight - 1)}
                zIndex={18}
                clickable={false}
              />
            ) : null}
            {active ? (
              <Polyline
                path={path}
                strokeColor="#4bd4ff"
                strokeOpacity={0.28}
                strokeWeight={weight + 6}
                zIndex={38}
                clickable={false}
              />
            ) : null}
            <Polyline
              path={path}
              strokeColor={color}
              strokeOpacity={dimmed ? 0.22 : active ? 0.98 : 0.72}
              strokeWeight={dimmed ? Math.max(2.5, weight - 2) : weight}
              zIndex={active ? 40 : isHovered ? 30 : 20}
              clickable
              onClick={() => onSelect(road)}
              onMouseOver={() => {
                setHoveredId(road.road_id)
                onHover?.(road)
              }}
              onMouseOut={() => {
                setHoveredId((current) =>
                  current === road.road_id ? null : current,
                )
                onHover?.(null)
              }}
            />
          </Fragment>
        ))
      })}
    </>
  )
}
