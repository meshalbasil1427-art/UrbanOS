import { GoogleMapsProvider } from './GoogleMapsProvider'
import { MapCameraController } from './MapCameraController'
import { MapCanvas } from './MapCanvas'
import { DistrictLayer } from './DistrictLayer'
import { FacilityLayer } from './FacilityLayer'
import { ProjectLayer } from './ProjectLayer'
import type { LayerVisibility } from '../ui/LayerToggle'
import type { MapSelection } from '../../types/api'
import type {
  DistrictGeoResponse,
  FacilityGeoResponse,
  ProjectGeoResponse,
  UIIResult,
} from '../../types/api'

interface MapViewProps {
  projects: ProjectGeoResponse[]
  facilities: FacilityGeoResponse[]
  districts: DistrictGeoResponse[]
  uiiByProjectId: Map<string, UIIResult>
  visibility: LayerVisibility
  temporaryLayerEnabled: boolean
  selection: MapSelection | null
  focusRoadId: string | null
  relatedProjects: ProjectGeoResponse[]
  relatedFacilities: FacilityGeoResponse[]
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

/**
 * Google Maps orchestrator — provider, canvas, camera, and optional temporary markers.
 * No synthetic road polylines. Temporary markers stay behind the diagnostic toggle.
 */
export function MapView({
  projects,
  facilities,
  districts,
  uiiByProjectId,
  visibility,
  temporaryLayerEnabled,
  selection,
  focusRoadId,
  relatedProjects,
  relatedFacilities,
  onProjectSelect,
  onFacilitySelect,
  onDistrictSelect,
}: MapViewProps) {
  const emphasizedProjectIds =
    temporaryLayerEnabled && focusRoadId != null
      ? new Set(relatedProjects.map((project) => project.project_id))
      : null
  const emphasizedFacilityIds =
    temporaryLayerEnabled && focusRoadId != null
      ? new Set(relatedFacilities.map((facility) => facility.facility_id))
      : null

  const showProjects = temporaryLayerEnabled && visibility.projects
  const showFacilities = temporaryLayerEnabled && visibility.facilities
  const showDistricts = temporaryLayerEnabled && visibility.districts

  return (
    <GoogleMapsProvider>
      <MapCanvas className="h-full w-full map-container">
        <MapCameraController
          selection={selection}
          focusRoadId={focusRoadId}
          relatedProjects={relatedProjects}
          relatedFacilities={relatedFacilities}
          projects={projects}
          facilities={facilities}
          districts={districts}
          temporaryLayerEnabled={temporaryLayerEnabled}
        />
        {/* Synthetic road polylines intentionally omitted — not trusted alignment. */}
        <ProjectLayer
          projects={projects}
          uiiByProjectId={uiiByProjectId}
          visible={showProjects}
          selectedProjectId={selectedProjectId(selection)}
          emphasizedProjectIds={emphasizedProjectIds}
          dimUnrelated={temporaryLayerEnabled && focusRoadId != null}
          onSelect={onProjectSelect}
        />
        <FacilityLayer
          facilities={facilities}
          visible={showFacilities}
          selectedFacilityId={selectedFacilityId(selection)}
          emphasizedFacilityIds={emphasizedFacilityIds}
          dimUnrelated={temporaryLayerEnabled && focusRoadId != null}
          onSelect={onFacilitySelect}
        />
        <DistrictLayer
          districts={districts}
          visible={showDistricts}
          selectedDistrictName={selectedDistrictName(selection)}
          onSelect={onDistrictSelect}
        />
      </MapCanvas>
    </GoogleMapsProvider>
  )
}
