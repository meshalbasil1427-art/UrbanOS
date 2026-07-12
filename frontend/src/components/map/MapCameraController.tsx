import { useEffect } from 'react'
import { useMap } from '@vis.gl/react-google-maps'

import {
  boundsFromRoadRelatedPoints,
  boundsFromSelection,
  boundsFromTrustedMarkers,
  type LatLngBoundsLiteral,
} from '../../lib/geoUtils'
import type { MapSelection } from '../../types/api'
import type {
  DistrictGeoResponse,
  FacilityGeoResponse,
  ProjectGeoResponse,
} from '../../types/api'

interface MapCameraControllerProps {
  selection: MapSelection | null
  focusRoadId: string | null
  relatedProjects: ProjectGeoResponse[]
  relatedFacilities: FacilityGeoResponse[]
  projects: ProjectGeoResponse[]
  facilities: FacilityGeoResponse[]
  districts: DistrictGeoResponse[]
  /** Only fit overview when temporary diagnostic markers are visible. */
  temporaryLayerEnabled: boolean
}

function applyBounds(map: google.maps.Map, bounds: LatLngBoundsLiteral, maxZoom = 15) {
  const googleBounds = new google.maps.LatLngBounds(
    { lat: bounds.south, lng: bounds.west },
    { lat: bounds.north, lng: bounds.east },
  )
  map.fitBounds(googleBounds, 48)
  const listener = google.maps.event.addListenerOnce(map, 'idle', () => {
    const zoom = map.getZoom()
    if (zoom != null && zoom > maxZoom) {
      map.setZoom(maxZoom)
    }
  })
  return () => {
    google.maps.event.removeListener(listener)
  }
}

/**
 * Camera / bounds controller — keeps framing logic out of the map canvas.
 * Does not invent road polyline locations.
 */
export function MapCameraController({
  selection,
  focusRoadId,
  relatedProjects,
  relatedFacilities,
  projects,
  facilities,
  districts,
  temporaryLayerEnabled,
}: MapCameraControllerProps) {
  const map = useMap()

  useEffect(() => {
    if (!map) return undefined

    if (focusRoadId && temporaryLayerEnabled) {
      const relatedBounds = boundsFromRoadRelatedPoints(
        relatedProjects,
        relatedFacilities,
      )
      if (relatedBounds) {
        return applyBounds(map, relatedBounds, 15)
      }
      return undefined
    }

    if (selection && temporaryLayerEnabled) {
      const selectionBounds = boundsFromSelection(selection)
      if (selectionBounds) {
        return applyBounds(map, selectionBounds, 15)
      }
    }

    if (temporaryLayerEnabled) {
      const overviewBounds = boundsFromTrustedMarkers({
        projects,
        facilities,
        districts,
      })
      if (overviewBounds) {
        return applyBounds(map, overviewBounds, 13)
      }
    }

    return undefined
  }, [
    map,
    selection,
    focusRoadId,
    relatedProjects,
    relatedFacilities,
    projects,
    facilities,
    districts,
    temporaryLayerEnabled,
  ])

  return null
}
