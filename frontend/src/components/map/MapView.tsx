import { useMemo, useState } from 'react'

import { GoogleMapsProvider } from './GoogleMapsProvider'
import { MapCameraController } from './MapCameraController'
import { MapCanvas } from './MapCanvas'
import { DistrictLayer } from './DistrictLayer'
import { FacilityLayer } from './FacilityLayer'
import { ProjectLayer } from './ProjectLayer'
import { RoadLayer } from './RoadLayer'
import { SchematicMap } from './SchematicMap'
import { isGoogleMapsConfigured } from '../../lib/googleMapsConfig'
import { roadNameLabelAr } from '../../lib/displayLabels'
import { roadTooltipAr } from '../../lib/mapCopy'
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
  coordinationContext: CoordinationMapContext | null
  relatedProjects: ProjectGeoResponse[]
  relatedFacilities: FacilityGeoResponse[]
  cameraToken: string
  overviewToken: string
  onRoadSelect: (road: RoadGeoResponse) => void
  onProjectSelect: (project: ProjectGeoResponse) => void
  onFacilitySelect: (facility: FacilityGeoResponse) => void
  onDistrictSelect: (district: DistrictGeoResponse) => void
}

export interface CoordinationMapContext {
  projects: readonly [ProjectGeoResponse, ProjectGeoResponse]
  labels: readonly [string, string]
  score?: number
  band?: string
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
  coordinationContext,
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
  const roadFocused = focusRoadId != null || coordinationContext != null
  const emphasizedProjectIds = useMemo(() => {
    if (coordinationContext) {
      return new Set(coordinationContext.projects.map((project) => project.project_id))
    }
    return focusRoadId
      ? new Set(relatedProjects.map((project) => project.project_id))
      : null
  }, [coordinationContext, focusRoadId, relatedProjects])
  const emphasizedFacilityIds = useMemo(
    () =>
      focusRoadId
        ? new Set(relatedFacilities.map((facility) => facility.facility_id))
        : null,
    [focusRoadId, relatedFacilities],
  )
  const emphasizedRoadIds = useMemo(
    () =>
      coordinationContext
        ? new Set(coordinationContext.projects.map((project) => project.road_id))
        : null,
    [coordinationContext],
  )

  const hoverTooltip = (() => {
    if (!hoveredRoad) return null
    const uri = uriByRoadId.get(hoveredRoad.road_id)
    return roadTooltipAr(
      roadNameLabelAr(hoveredRoad.road_name),
      uri?.final_score,
    )
  })()

  /* No Google Maps key/mapId configured — fall back to the schematic map so
   * the map-centric decision journey stays fully usable, rendering the same
   * real geometry with matching selection semantics. */
  if (!isGoogleMapsConfigured()) {
    return (
      <SchematicMap
        roads={roads}
        projects={projects}
        facilities={facilities}
        districts={districts}
        uriByRoadId={uriByRoadId}
        uiiByProjectId={uiiByProjectId}
        visibility={visibility}
        selection={selection}
        focusRoadId={focusRoadId}
        coordinationContext={coordinationContext}
        relatedProjects={relatedProjects}
        relatedFacilities={relatedFacilities}
        onRoadSelect={onRoadSelect}
        onProjectSelect={onProjectSelect}
        onFacilitySelect={onFacilitySelect}
        onDistrictSelect={onDistrictSelect}
      />
    )
  }

  return (
    <GoogleMapsProvider>
      <div className="relative h-full w-full">
        <MapCanvas className="h-full w-full map-container">
          <MapCameraController
            selection={selection}
            focusRoadId={focusRoadId}
            coordinationProjects={coordinationContext?.projects ?? null}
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
            emphasizedRoadIds={emphasizedRoadIds}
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
          <div className="pointer-events-none absolute start-3 bottom-10 z-10 max-w-xs rounded-xl border border-[rgba(64,130,230,0.35)] bg-[rgba(8,21,43,0.94)] px-3 py-2 text-xs leading-relaxed text-[#f4f8ff] shadow-lg">
            {hoverTooltip}
          </div>
        ) : null}
      </div>
    </GoogleMapsProvider>
  )
}
