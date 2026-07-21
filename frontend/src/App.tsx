import { useCallback, useMemo, useState } from 'react'

import { ProductShell } from './components/layout/ProductShell'
import { WelcomeLayer } from './components/layout/WelcomeLayer'
import { ErrorState } from './components/ui/ErrorState'
import { LoadingState } from './components/ui/LoadingState'
import { MapEvidenceView } from './components/views/MapEvidenceView'
import { ProjectConflictsView } from './components/views/ProjectConflictsView'
import { ProjectTrafficImpactView } from './components/views/ProjectTrafficImpactView'
import { RoadFileView } from './components/views/RoadFileView'
import { StageOverviewView } from './components/views/StageOverviewView'
import {
  ProductContextProvider,
  resolveMapSelection,
  useProductContext,
} from './context/ProductContext'
import { useMapData } from './hooks/useMapData'
import type { ProductStep } from './lib/productSteps'
import type {
  DistrictGeoResponse,
  FacilityGeoResponse,
  ProjectGeoResponse,
  RoadGeoResponse,
} from './types/api'

const WELCOME_DISMISSED_KEY = 'rased.welcome.dismissed'

function ProductApp() {
  const mapData = useMapData()
  const { selectedRoadId, selectedProjectId, selectRoad, selectProject } =
    useProductContext()
  /* The map workspace is the product's front door — every other step is a
   * supporting page reached through the rail, not the entry experience. */
  const [step, setStep] = useState<ProductStep>('map')
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(
    null,
  )
  const [selectedDistrictName, setSelectedDistrictName] = useState<string | null>(
    null,
  )
  const [welcomeDismissed, setWelcomeDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(WELCOME_DISMISSED_KEY) === '1'
    } catch {
      return false
    }
  })

  const dismissWelcome = useCallback(() => {
    setWelcomeDismissed(true)
    try {
      window.localStorage.setItem(WELCOME_DISMISSED_KEY, '1')
    } catch {
      /* localStorage unavailable — the layer simply reappears next visit. */
    }
  }, [])

  const geo = mapData.geo
  const apiAvailability = mapData.availability.overall
  const apiConnected = apiAvailability === 'available'
  const canRetryConnection =
    mapData.availability.unavailableLayers.length > 0 &&
    !Object.values(mapData.availability.layers).includes('loading')

  const mapSelection = useMemo(() => {
    if (!geo) return null
    if (selectedFacilityId) {
      const facility = geo.facilities.find(
        (item) => item.facility_id === selectedFacilityId,
      )
      if (facility) return { type: 'facility' as const, facility }
    }
    if (selectedDistrictName) {
      const district = geo.districts.find(
        (item) => item.district_name === selectedDistrictName,
      )
      if (district) return { type: 'district' as const, district }
    }
    return resolveMapSelection({
      selectedRoadId,
      selectedProjectId,
      roads: geo.roads,
      projects: geo.projects,
    })
  }, [
    geo,
    selectedRoadId,
    selectedProjectId,
    selectedFacilityId,
    selectedDistrictName,
  ])

  const handleSelectRoad = useCallback((roadId: string) => {
    selectRoad(roadId)
    selectProject(null)
    setSelectedFacilityId(null)
    setSelectedDistrictName(null)
  }, [selectProject, selectRoad])

  const handleSelectProject = useCallback((projectId: string) => {
    selectProject(projectId)
    const project = geo?.projects.find((item) => item.project_id === projectId)
    if (project) selectRoad(project.road_id)
    setSelectedFacilityId(null)
    setSelectedDistrictName(null)
  }, [geo, selectProject, selectRoad])

  const handleSelectFacility = useCallback((facility: FacilityGeoResponse) => {
    selectProject(null)
    selectRoad(facility.road_id)
    setSelectedDistrictName(null)
    setSelectedFacilityId(facility.facility_id)
  }, [selectProject, selectRoad])

  const handleSelectDistrict = useCallback((district: DistrictGeoResponse) => {
    selectProject(null)
    selectRoad(null)
    setSelectedFacilityId(null)
    setSelectedDistrictName(district.district_name)
  }, [selectProject, selectRoad])

  const handleMapRoadSelect = useCallback(
    (road: RoadGeoResponse) => handleSelectRoad(road.road_id),
    [handleSelectRoad],
  )

  const handleMapProjectSelect = useCallback(
    (project: ProjectGeoResponse) => handleSelectProject(project.project_id),
    [handleSelectProject],
  )

  const handleClearSelection = useCallback(() => {
    selectRoad(null)
    selectProject(null)
    setSelectedFacilityId(null)
    setSelectedDistrictName(null)
  }, [selectProject, selectRoad])

  if (mapData.loading && !geo) {
    return (
      <div dir="rtl" lang="ar" className="urban-app h-full">
        <LoadingState />
      </div>
    )
  }

  if (!geo) {
    return (
      <div dir="rtl" lang="ar" className="urban-app h-full">
        <ProductShell
          step={step}
          apiAvailability={apiAvailability}
          modelReferenceDate={mapData.modelReferenceDate}
          onNavigate={setStep}
          onRetryConnection={canRetryConnection ? mapData.reload : undefined}
        >
          <div className="flex h-full items-center justify-center p-6">
            <div className="max-w-lg">
              <ErrorState
                messages={
                  mapData.errors.length > 0
                    ? mapData.errors
                    : ['تعذر الاتصال بخدمة منصة راصد.']
                }
                onRetry={mapData.reload}
              />
            </div>
          </div>
        </ProductShell>
      </div>
    )
  }

  return (
    <div dir="rtl" lang="ar" className="urban-app h-full">
      <ProductShell
        step={step}
        apiAvailability={apiAvailability}
        modelReferenceDate={mapData.modelReferenceDate}
        onNavigate={setStep}
        onRetryConnection={canRetryConnection ? mapData.reload : undefined}
      >
        {step === 'overview' ? (
          <StageOverviewView
            apiConnected={apiConnected}
            counts={geo.counts}
            onNavigate={setStep}
          />
        ) : step === 'roadFile' ? (
          <RoadFileView
            roads={geo.roads}
            projects={geo.projects}
            facilities={geo.facilities}
            uriByRoadId={mapData.uriByRoadId}
            projectsById={mapData.projectsById}
            complaintsByRoadId={mapData.complaintsByRoadId}
            complaintsAvailable={mapData.complaintsAvailable}
            roadsById={mapData.roadsById}
            selectedRoadId={selectedRoadId}
            onSelectRoad={handleSelectRoad}
            onNavigate={setStep}
          />
        ) : step === 'conflicts' ? (
          <ProjectConflictsView
            geoProjects={geo.projects}
            geoRoads={geo.roads}
            projectsById={mapData.projectsById}
            roadAdjacency={mapData.roadAdjacency}
          />
        ) : step === 'trafficImpact' ? (
          <ProjectTrafficImpactView
            geoProjects={geo.projects}
            geoRoads={geo.roads}
            facilities={geo.facilities}
            projectsById={mapData.projectsById}
            uiiByProjectId={mapData.uiiByProjectId}
            roadAdjacency={mapData.roadAdjacency}
            roadAdjacencyAvailable={mapData.roadAdjacencyAvailable}
            trafficByRoadId={mapData.trafficByRoadId}
            trafficAvailable={mapData.trafficAvailable}
            selectedProjectId={selectedProjectId}
            onSelectProject={handleSelectProject}
            onNavigate={setStep}
          />
        ) : (
          <MapEvidenceView
            roads={geo.roads}
            projects={geo.projects}
            facilities={geo.facilities}
            districts={geo.districts}
            uriByRoadId={mapData.uriByRoadId}
            uiiByProjectId={mapData.uiiByProjectId}
            projectsById={mapData.projectsById}
            facilitiesById={mapData.facilitiesById}
            complaintsByRoadId={mapData.complaintsByRoadId}
            complaintsAvailable={mapData.complaintsAvailable}
            selection={mapSelection}
            spatialLoading={mapData.geoLoading}
            spatialError={mapData.geoError}
            onRetrySpatial={mapData.reload}
            onRoadSelect={handleMapRoadSelect}
            onProjectSelect={handleMapProjectSelect}
            onFacilitySelect={handleSelectFacility}
            onDistrictSelect={handleSelectDistrict}
            onClearSelection={handleClearSelection}
            onNavigate={setStep}
          />
        )}
      </ProductShell>

      {!welcomeDismissed ? <WelcomeLayer onDismiss={dismissWelcome} /> : null}
    </div>
  )
}

function App() {
  return (
    <ProductContextProvider>
      <ProductApp />
    </ProductContextProvider>
  )
}

export default App
