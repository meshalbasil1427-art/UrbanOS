import { useEffect } from 'react'
import { MapContainer, TileLayer, useMap } from 'react-leaflet'
import type { LatLngBoundsExpression } from 'leaflet'

import {
  RIYADH_FALLBACK_CENTER,
  boundsFromRoadRelatedPoints,
  boundsFromSelection,
  boundsFromTrustedMarkers,
} from '../../lib/geoUtils'
import type { MapSelection } from '../../types/api'
import type {
  DistrictGeoResponse,
  FacilityGeoResponse,
  ProjectGeoResponse,
  UIIResult,
} from '../../types/api'
import { DistrictLayer } from './DistrictLayer'
import { FacilityLayer } from './FacilityLayer'
import { ProjectLayer } from './ProjectLayer'
import type { LayerVisibility } from '../ui/LayerToggle'

interface MapViewProps {
  projects: ProjectGeoResponse[]
  facilities: FacilityGeoResponse[]
  districts: DistrictGeoResponse[]
  uiiByProjectId: Map<string, UIIResult>
  visibility: LayerVisibility
  selection: MapSelection | null
  focusRoadId: string | null
  relatedProjects: ProjectGeoResponse[]
  relatedFacilities: FacilityGeoResponse[]
  onProjectSelect: (project: ProjectGeoResponse) => void
  onFacilitySelect: (facility: FacilityGeoResponse) => void
  onDistrictSelect: (district: DistrictGeoResponse) => void
}

function MapFocus({
  selection,
  focusRoadId,
  relatedProjects,
  relatedFacilities,
  projects,
  facilities,
  districts,
}: {
  selection: MapSelection | null
  focusRoadId: string | null
  relatedProjects: ProjectGeoResponse[]
  relatedFacilities: FacilityGeoResponse[]
  projects: ProjectGeoResponse[]
  facilities: FacilityGeoResponse[]
  districts: DistrictGeoResponse[]
}) {
  const map = useMap()

  useEffect(() => {
    if (focusRoadId) {
      const relatedBounds = boundsFromRoadRelatedPoints(
        relatedProjects,
        relatedFacilities,
      )
      if (relatedBounds) {
        map.fitBounds(relatedBounds, { padding: [48, 48], maxZoom: 15 })
      }
      // No related points → do not invent a location or jump randomly.
      return
    }

    if (selection) {
      const selectionBounds = boundsFromSelection(selection)
      if (selectionBounds) {
        map.fitBounds(selectionBounds, { padding: [36, 36], maxZoom: 15 })
        return
      }
    }

    const overviewBounds = boundsFromTrustedMarkers({
      projects,
      facilities,
      districts,
    })
    if (overviewBounds) {
      map.fitBounds(overviewBounds as LatLngBoundsExpression, { padding: [48, 48] })
    }
  }, [
    map,
    selection,
    focusRoadId,
    relatedProjects,
    relatedFacilities,
    projects,
    facilities,
    districts,
  ])

  return null
}

function selectedProjectId(selection: MapSelection | null): string | null {
  return selection?.type === 'project' ? selection.project.project_id : null
}

function selectedFacilityId(selection: MapSelection | null): string | null {
  return selection?.type === 'facility' ? selection.facility.facility_id : null
}

function selectedDistrictName(selection: MapSelection | null): string | null {
  return selection?.type === 'district' ? selection.district.district_name : null
}

export function MapView({
  projects,
  facilities,
  districts,
  uiiByProjectId,
  visibility,
  selection,
  focusRoadId,
  relatedProjects,
  relatedFacilities,
  onProjectSelect,
  onFacilitySelect,
  onDistrictSelect,
}: MapViewProps) {
  const emphasizedProjectIds =
    focusRoadId != null
      ? new Set(relatedProjects.map((project) => project.project_id))
      : null
  const emphasizedFacilityIds =
    focusRoadId != null
      ? new Set(relatedFacilities.map((facility) => facility.facility_id))
      : null

  return (
    <MapContainer
      center={RIYADH_FALLBACK_CENTER}
      zoom={12}
      className="h-full w-full map-container rounded-lg"
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        subdomains="abcd"
      />
      <MapFocus
        selection={selection}
        focusRoadId={focusRoadId}
        relatedProjects={relatedProjects}
        relatedFacilities={relatedFacilities}
        projects={projects}
        facilities={facilities}
        districts={districts}
      />
      {/* Synthetic road polylines intentionally omitted — not trusted alignment. */}
      <ProjectLayer
        projects={projects}
        uiiByProjectId={uiiByProjectId}
        visible={visibility.projects}
        selectedProjectId={selectedProjectId(selection)}
        emphasizedProjectIds={emphasizedProjectIds}
        dimUnrelated={focusRoadId != null}
        onSelect={onProjectSelect}
      />
      <FacilityLayer
        facilities={facilities}
        visible={visibility.facilities}
        selectedFacilityId={selectedFacilityId(selection)}
        emphasizedFacilityIds={emphasizedFacilityIds}
        dimUnrelated={focusRoadId != null}
        onSelect={onFacilitySelect}
      />
      <DistrictLayer
        districts={districts}
        visible={visibility.districts}
        selectedDistrictName={selectedDistrictName(selection)}
        onSelect={onDistrictSelect}
      />
    </MapContainer>
  )
}
