import { useEffect, useRef } from 'react'
import { useMap } from '@vis.gl/react-google-maps'

import {
  boundsFromRoadGeometry,
  boundsFromSelection,
  boundsFromUrbanOsCoverage,
  type LatLngBoundsLiteral,
} from '../../lib/geoUtils'
import type { MapSelection } from '../../types/api'
import type {
  DistrictGeoResponse,
  FacilityGeoResponse,
  ProjectGeoResponse,
  RoadGeoResponse,
} from '../../types/api'

interface MapCameraControllerProps {
  selection: MapSelection | null
  focusRoadId: string | null
  relatedProjects: ProjectGeoResponse[]
  relatedFacilities: FacilityGeoResponse[]
  coordinationProjects: readonly [ProjectGeoResponse, ProjectGeoResponse] | null
  roads: RoadGeoResponse[]
  projects: ProjectGeoResponse[]
  facilities: FacilityGeoResponse[]
  districts: DistrictGeoResponse[]
  /** Changes only when an intentional fit is requested (selection / reset). */
  cameraToken: string
  /** Changes when the coverage overview should be re-applied (reset / first load). */
  overviewToken: string
}

function applyBounds(map: google.maps.Map, bounds: LatLngBoundsLiteral, maxZoom = 15) {
  const googleBounds = new google.maps.LatLngBounds(
    { lat: bounds.south, lng: bounds.west },
    { lat: bounds.north, lng: bounds.east },
  )
  map.fitBounds(googleBounds, 56)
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
 * Camera controller — fits once per intentional token change.
 * Filter/toggle updates must not pass a new cameraToken.
 */
export function MapCameraController({
  selection,
  focusRoadId,
  relatedProjects,
  relatedFacilities,
  coordinationProjects,
  roads,
  projects,
  facilities,
  districts,
  cameraToken,
  overviewToken,
}: MapCameraControllerProps) {
  const map = useMap()
  const lastOverviewToken = useRef<string | null>(null)
  const lastCameraToken = useRef<string | null>(null)

  useEffect(() => {
    if (!map) return undefined
    if (lastOverviewToken.current === overviewToken) return undefined
    lastOverviewToken.current = overviewToken

    const overviewBounds = boundsFromUrbanOsCoverage({
      roads,
      projects,
      facilities,
      districts,
    })
    if (!overviewBounds) return undefined
    return applyBounds(map, overviewBounds, 13)
  }, [map, overviewToken, roads, projects, facilities, districts])

  useEffect(() => {
    if (!map) return undefined
    if (!cameraToken) return undefined
    if (lastCameraToken.current === cameraToken) return undefined
    lastCameraToken.current = cameraToken

    if (coordinationProjects) {
      const points = coordinationProjects.map((project) => project.location)
      const south = Math.min(...points.map((point) => point.lat))
      const north = Math.max(...points.map((point) => point.lat))
      const west = Math.min(...points.map((point) => point.lng))
      const east = Math.max(...points.map((point) => point.lng))
      return applyBounds(map, { south, north, west, east }, 15)
    }

    if (selection?.type === 'road' || (focusRoadId && selection?.type !== 'project')) {
      const road =
        selection?.type === 'road'
          ? selection.road
          : roads.find((item) => item.road_id === focusRoadId)
      if (road) {
        const roadBounds = boundsFromRoadGeometry(road)
        if (roadBounds) return applyBounds(map, roadBounds, 15)
      }
    }

    if (selection) {
      const selectionBounds = boundsFromSelection(selection)
      if (selectionBounds) return applyBounds(map, selectionBounds, 15)
    }

    return undefined
  }, [
    map,
    cameraToken,
    selection,
    focusRoadId,
    relatedProjects,
    relatedFacilities,
    coordinationProjects,
    roads,
  ])

  return null
}
