import { useMemo, useState } from 'react'
import { DivIcon } from 'leaflet'
import { Marker, Tooltip } from 'react-leaflet'
import type { LeafletMouseEvent } from 'leaflet'

import {
  APPROXIMATE_POSITION_BADGE_AR,
  districtLabelAr,
} from '../../lib/displayLabels'
import { pointToLeaflet } from '../../lib/geoUtils'
import type { DistrictGeoResponse } from '../../types/api'

interface DistrictLayerProps {
  districts: DistrictGeoResponse[]
  visible: boolean
  selectedDistrictName: string | null
  onSelect: (district: DistrictGeoResponse) => void
}

function districtIcon(selected: boolean): DivIcon {
  return new DivIcon({
    className: `map-shape-marker map-shape-district ${selected ? 'is-selected' : ''}`,
    html: '<span class="map-shape-marker__glyph" aria-hidden="true"></span>',
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  })
}

export function DistrictLayer({
  districts,
  visible,
  selectedDistrictName,
  onSelect,
}: DistrictLayerProps) {
  const [hoveredDistrictName, setHoveredDistrictName] = useState<string | null>(null)

  const icons = useMemo(
    () => ({
      normal: districtIcon(false),
      selected: districtIcon(true),
    }),
    [],
  )

  if (!visible) {
    return null
  }

  return (
    <>
      {districts.map((district) => {
        const isSelected = selectedDistrictName === district.district_name
        const isHovered = hoveredDistrictName === district.district_name
        const showLabel = isSelected || isHovered

        return (
          <Marker
            key={district.district_name}
            position={pointToLeaflet(district.centroid.lat, district.centroid.lng)}
            icon={isSelected ? icons.selected : icons.normal}
            opacity={isSelected || isHovered ? 1 : 0.85}
            eventHandlers={{
              click: () => onSelect(district),
              mouseover: (_event: LeafletMouseEvent) => {
                setHoveredDistrictName(district.district_name)
              },
              mouseout: () => {
                setHoveredDistrictName(null)
              },
            }}
          >
            {showLabel ? (
              <Tooltip
                permanent={isSelected}
                direction="top"
                offset={[0, -8]}
                opacity={1}
                className="district-tooltip"
              >
                <div>
                  {districtLabelAr(district.district_name)}
                  <br />
                  <span style={{ opacity: 0.85 }}>حي — نقطة مرجعية تقريبية</span>
                  <br />
                  <span style={{ opacity: 0.75 }}>{APPROXIMATE_POSITION_BADGE_AR}</span>
                </div>
              </Tooltip>
            ) : null}
          </Marker>
        )
      })}
    </>
  )
}
