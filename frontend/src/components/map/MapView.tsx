import { useState } from 'react'

import { GoogleMapsProvider } from './GoogleMapsProvider'
import { MapCameraController } from './MapCameraController'
import { MapCanvas } from './MapCanvas'
import { DistrictLayer } from './DistrictLayer'
import { FacilityLayer } from './FacilityLayer'
import { ProjectLayer } from './ProjectLayer'
import { RoadLayer } from './RoadLayer'
import {
  districtLabelAr,
  roadNameLabelAr,
  roadTypeLabelAr,
  uriBandLabelAr,
  unavailableLabel,
} from '../../lib/displayLabels'
import { decisionFlagLabelAr } from '../../lib/decisionLabels'
import { getCachedRoadDecision } from '../../hooks/useLazyRoadDecision'
import type { LayerVisibility } from '../ui/LayerToggle'
import type { MapSelection } from '../../types/api'
import type {
  DistrictGeoResponse,
  FacilityGeoResponse,
  ProjectGeoResponse,
  RoadGeoResponse,
  UIIResult,
  URIResult,
} from '../../types/api'

interface MapViewProps {
  roads: RoadGeoResponse[]
  projects: ProjectGeoResponse[]
  facilities: FacilityGeoResponse[]
  districts: DistrictGeoResponse[]
  uriByRoadId: Map<string, URIResult>
  uiiByProjectId: Map<string, UIIResult>
  visibility: LayerVisibility
  selection: MapSelection | null
  focusRoadId: string | null
  relatedProjects: ProjectGeoResponse[]
  relatedFacilities: FacilityGeoResponse[]
  cameraToken: string
  overviewToken: string
  onRoadSelect: (road: RoadGeoResponse) => void
  onProjectSelect: (project: ProjectGeoResponse) => void
  onFacilitySelect: (facility: FacilityGeoResponse) => void
  onDistrictSelect: (district: DistrictGeoResponse) => void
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

function selectedRoadId(selection: MapSelection | null): string | null {
  return selection?.type === 'road' ? selection.road.road_id : null
}

/**
 * Google Maps orchestrator — provider, canvas, camera, and operational layers.
 */
export function MapView({
  roads,
  projects,
  facilities,
  districts,
  uriByRoadId,
  uiiByProjectId,
  visibility,
  selection,
  focusRoadId,
  relatedProjects,
  relatedFacilities,
  cameraToken,
  overviewToken,
  onRoadSelect,
  onProjectSelect,
  onFacilitySelect,
  onDistrictSelect,
}: MapViewProps) {
  const [hoveredRoad, setHoveredRoad] = useState<RoadGeoResponse | null>(null)
  const roadFocused = focusRoadId != null
  const emphasizedProjectIds = roadFocused
    ? new Set(relatedProjects.map((project) => project.project_id))
    : null
  const emphasizedFacilityIds = roadFocused
    ? new Set(relatedFacilities.map((facility) => facility.facility_id))
    : null

  const hoverTooltip = (() => {
    if (!hoveredRoad) return null
    const uri = uriByRoadId.get(hoveredRoad.road_id)
    const cachedDecision = getCachedRoadDecision(hoveredRoad.road_id)
    return [
      roadNameLabelAr(hoveredRoad.road_name),
      districtLabelAr(hoveredRoad.district),
      roadTypeLabelAr(hoveredRoad.road_type),
      uri ? `URI ${uri.final_score} · ${uriBandLabelAr(uri.band)}` : unavailableLabel(),
      cachedDecision
        ? decisionFlagLabelAr(cachedDecision.primary_flag)
        : null,
    ]
      .filter(Boolean)
      .join(' · ')
  })()

  return (
    <GoogleMapsProvider>
      <div className="relative h-full w-full">
        <MapCanvas className="h-full w-full map-container">
          <MapCameraController
            selection={selection}
            focusRoadId={focusRoadId}
            relatedProjects={relatedProjects}
            relatedFacilities={relatedFacilities}
            roads={roads}
            projects={projects}
            facilities={facilities}
            districts={districts}
            cameraToken={cameraToken}
            overviewToken={overviewToken}
          />
          <DistrictLayer
            districts={districts}
            visible={visibility.districts}
            selectedDistrictName={selectedDistrictName(selection)}
            onSelect={onDistrictSelect}
          />
          <RoadLayer
            roads={roads}
            uriByRoadId={uriByRoadId}
            visible={visibility.roads}
            selectedRoadId={selectedRoadId(selection)}
            focusRoadId={focusRoadId}
            onSelect={onRoadSelect}
            onHover={setHoveredRoad}
          />
          <ProjectLayer
            projects={projects}
            uiiByProjectId={uiiByProjectId}
            visible={visibility.projects}
            selectedProjectId={selectedProjectId(selection)}
            emphasizedProjectIds={emphasizedProjectIds}
            dimUnrelated={roadFocused}
            onSelect={onProjectSelect}
          />
          <FacilityLayer
            facilities={facilities}
            visible={visibility.facilities}
            selectedFacilityId={selectedFacilityId(selection)}
            emphasizedFacilityIds={emphasizedFacilityIds}
            dimUnrelated={roadFocused}
            onSelect={onFacilitySelect}
          />
        </MapCanvas>
        {hoverTooltip ? (
          <div className="pointer-events-none absolute start-3 top-3 z-10 max-w-sm rounded-lg border border-slate-700/80 bg-slate-950/95 px-3 py-2 text-xs leading-relaxed text-slate-100 shadow-lg">
            {hoverTooltip}
          </div>
        ) : null}
      </div>
    </GoogleMapsProvider>
  )
}
