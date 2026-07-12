import { AdvancedMarker } from '@vis.gl/react-google-maps'

import {
  MAP_TEMPORARY_POSITION_BADGE_AR,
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
  if (!visible) {
    return null
  }

  return (
    <>
      {districts.map((district) => {
        const isSelected = selectedDistrictName === district.district_name
        const title = [
          districtLabelAr(district.district_name),
          'حي — نقطة مرجعية مؤقتة',
          MAP_TEMPORARY_POSITION_BADGE_AR,
        ].join(' — ')

        return (
          <AdvancedMarker
            key={district.district_name}
            position={{
              lat: district.centroid.lat,
              lng: district.centroid.lng,
            }}
            title={title}
            zIndex={isSelected ? 25 : 10}
            onClick={() => onSelect(district)}
          >
            <button
              type="button"
              aria-label={title}
              className={`map-gmarker map-gmarker--district ${isSelected ? 'is-selected' : ''}`}
            />
          </AdvancedMarker>
        )
      })}
    </>
  )
}
