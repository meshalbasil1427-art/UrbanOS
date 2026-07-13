import { AdvancedMarker, Polygon } from '@vis.gl/react-google-maps'
import { useMemo } from 'react'

import { districtGeometryPaths } from '../../lib/geoGeometry'
import {
  DISTRICT_COLOR,
  DISTRICT_STROKE,
  SELECTION_HIGHLIGHT,
} from '../../lib/mapStyles'
import {
  MAP_DISTRICT_OSM_BOUNDARY_NOTE_AR,
  districtLabelAr,
} from '../../lib/displayLabels'
import type { DistrictGeoResponse } from '../../types/api'

interface DistrictLayerProps {
  districts: DistrictGeoResponse[]
  visible: boolean
  selectedDistrictName: string | null
  onSelect: (district: DistrictGeoResponse) => void
}

export function DistrictLayer({
  districts,
  visible,
  selectedDistrictName,
  onSelect,
}: DistrictLayerProps) {
  const items = useMemo(() => {
    if (!visible) return []
    return districts.map((district) => ({
      district,
      polygons: districtGeometryPaths(district.geometry),
      pointFallback:
        !district.geometry || district.geometry.type === 'Point'
          ? district.centroid
          : null,
    }))
  }, [districts, visible])

  if (!visible) return null

  return (
    <>
      {items.map(({ district, polygons, pointFallback }) => {
        const selected = selectedDistrictName === district.district_name
        const title = `${districtLabelAr(district.district_name)} — ${MAP_DISTRICT_OSM_BOUNDARY_NOTE_AR}`

        if (pointFallback && polygons.length === 0) {
          return (
            <AdvancedMarker
              key={district.district_name}
              position={pointFallback}
              title={title}
              zIndex={selected ? 25 : 5}
              onClick={() => onSelect(district)}
            >
              <button
                type="button"
                aria-label={title}
                className={`map-gmarker map-gmarker--district ${selected ? 'is-selected' : ''}`}
              />
            </AdvancedMarker>
          )
        }

        return polygons.map((paths, polyIndex) => (
          <Polygon
            key={`${district.district_name}-${polyIndex}`}
            paths={paths}
            fillColor={DISTRICT_COLOR}
            fillOpacity={selected ? 0.16 : 0.05}
            strokeColor={selected ? SELECTION_HIGHLIGHT : DISTRICT_STROKE}
            strokeOpacity={selected ? 0.95 : 0.55}
            strokeWeight={selected ? 2.25 : 1.25}
            clickable
            zIndex={selected ? 8 : 2}
            onClick={() => onSelect(district)}
          />
        ))
      })}
    </>
  )
}
