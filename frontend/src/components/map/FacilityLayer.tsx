import { AdvancedMarker } from '@vis.gl/react-google-maps'

import {
  facilityNameLabelAr,
  facilityTypeLabelAr,
} from '../../lib/displayLabels'
import { facilityTooltipAr } from '../../lib/mapCopy'
import type { FacilityGeoResponse } from '../../types/api'

interface FacilityLayerProps {
  facilities: FacilityGeoResponse[]
  visible: boolean
  selectedFacilityId: string | null
  emphasizedFacilityIds?: Set<string> | null
  dimUnrelated?: boolean
  onSelect: (facility: FacilityGeoResponse) => void
}

const SENSITIVE_TYPES = new Set(['hospital', 'school', 'fire_station', 'police'])

const GLYPH: Record<string, string> = {
  hospital: '+',
  school: 'م',
  mosque: 'ج',
  fire_station: 'إ',
  police: 'ش',
}

export function FacilityLayer({
  facilities,
  visible,
  selectedFacilityId,
  emphasizedFacilityIds = null,
  dimUnrelated = false,
  onSelect,
}: FacilityLayerProps) {
  if (!visible) return null

  return (
    <>
      {facilities.map((facility) => {
        const isSelected = selectedFacilityId === facility.facility_id
        const isEmphasized =
          !emphasizedFacilityIds ||
          emphasizedFacilityIds.has(facility.facility_id)
        const isDimmed = dimUnrelated && emphasizedFacilityIds && !isEmphasized
        const sensitive = SENSITIVE_TYPES.has(facility.facility_type ?? '')
        const name = facilityNameLabelAr(facility.facility_name)
        const type = facilityTypeLabelAr(facility.facility_type)
        const title = facilityTooltipAr(name, type)
        const glyph = GLYPH[facility.facility_type ?? ''] ?? '•'

        return (
          <AdvancedMarker
            key={facility.facility_id}
            position={{
              lat: facility.location.lat,
              lng: facility.location.lng,
            }}
            title={title}
            zIndex={isSelected ? 55 : sensitive ? 42 : 35}
            onClick={() => onSelect(facility)}
          >
            <button
              type="button"
              aria-label={title}
              className={`map-gmarker map-gmarker--facility ${isSelected ? 'is-selected' : ''} ${isDimmed ? 'is-dimmed' : ''} ${sensitive ? 'is-sensitive' : ''}`}
            >
              {glyph}
            </button>
          </AdvancedMarker>
        )
      })}
    </>
  )
}
