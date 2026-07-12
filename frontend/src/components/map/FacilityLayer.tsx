import { useMemo, useState } from 'react'
import { DivIcon } from 'leaflet'
import { Marker, Tooltip } from 'react-leaflet'
import type { LeafletMouseEvent } from 'leaflet'

import {
  APPROXIMATE_POSITION_BADGE_AR,
  facilityTypeLabelAr,
} from '../../lib/displayLabels'
import { pointToLeaflet } from '../../lib/geoUtils'
import type { FacilityGeoResponse } from '../../types/api'

interface FacilityLayerProps {
  facilities: FacilityGeoResponse[]
  visible: boolean
  selectedFacilityId: string | null
  emphasizedFacilityIds?: Set<string> | null
  dimUnrelated?: boolean
  onSelect: (facility: FacilityGeoResponse) => void
}

function facilityIcon(selected: boolean, dimmed: boolean): DivIcon {
  const state = selected ? 'is-selected' : dimmed ? 'is-dimmed' : ''
  return new DivIcon({
    className: `map-shape-marker map-shape-facility ${state}`,
    html: '<span class="map-shape-marker__glyph" aria-hidden="true"></span>',
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  })
}

export function FacilityLayer({
  facilities,
  visible,
  selectedFacilityId,
  emphasizedFacilityIds = null,
  dimUnrelated = false,
  onSelect,
}: FacilityLayerProps) {
  const [hoveredFacilityId, setHoveredFacilityId] = useState<string | null>(null)

  const icons = useMemo(
    () => ({
      normal: facilityIcon(false, false),
      selected: facilityIcon(true, false),
      dimmed: facilityIcon(false, true),
    }),
    [],
  )

  if (!visible) {
    return null
  }

  return (
    <>
      {facilities.map((facility) => {
        const isSelected = selectedFacilityId === facility.facility_id
        const isHovered = hoveredFacilityId === facility.facility_id
        const isEmphasized =
          !emphasizedFacilityIds || emphasizedFacilityIds.has(facility.facility_id)
        const isDimmed = dimUnrelated && emphasizedFacilityIds && !isEmphasized
        const icon = isSelected
          ? icons.selected
          : isDimmed
            ? icons.dimmed
            : icons.normal

        return (
          <Marker
            key={facility.facility_id}
            position={pointToLeaflet(facility.location.lat, facility.location.lng)}
            icon={icon}
            opacity={isDimmed ? 0.35 : isHovered ? 1 : 0.92}
            eventHandlers={{
              click: () => onSelect(facility),
              mouseover: (_event: LeafletMouseEvent) => {
                setHoveredFacilityId(facility.facility_id)
              },
              mouseout: () => {
                setHoveredFacilityId(null)
              },
            }}
          >
            <Tooltip sticky className="map-tooltip map-tooltip-muted">
              <div>
                <strong>
                  {facility.facility_name ?? facility.facility_id}
                </strong>
                <br />
                {facilityTypeLabelAr(facility.facility_type)}
                <br />
                <span style={{ opacity: 0.8 }}>{APPROXIMATE_POSITION_BADGE_AR}</span>
              </div>
            </Tooltip>
          </Marker>
        )
      })}
    </>
  )
}
