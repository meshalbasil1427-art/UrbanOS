import { useMemo, useState } from 'react'

import { ProductShell } from './components/layout/ProductShell'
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

function ProductApp() {
  const mapData = useMapData()
  const { selectedRoadId, selectedProjectId, selectRoad, selectProject } = useProductContext()
  const [step, setStep] = useState<ProductStep>('overview')

  const geo = mapData.geo
  const apiConnected = geo !== null

  const mapSelection = useMemo(() => {
    if (!geo) return null
    return resolveMapSelection({
      selectedRoadId,
      selectedProjectId,
      roads: geo.roads,
      projects: geo.projects,
    })
  }, [geo, selectedRoadId, selectedProjectId])

  const handleSelectRoad = (roadId: string) => {
    selectRoad(roadId)
  }

  const handleSelectProject = (projectId: string) => {
    selectProject(projectId)
    const project = geo?.projects.find((item) => item.project_id === projectId)
    if (project) selectRoad(project.road_id)
  }

  if (mapData.loading && !geo) {
    return (
      <div dir="rtl" lang="ar" className="min-h-screen bg-[#070d18] text-slate-100">
        <LoadingState />
      </div>
    )
  }

  if (!geo) {
    return (
      <div dir="rtl" lang="ar" className="min-h-screen bg-[#070d18] text-slate-100">
        <ProductShell step={step} apiConnected={false} onNavigate={setStep}>
          <div className="flex min-h-[60vh] items-center justify-center p-6">
            <div className="max-w-lg">
              <ErrorState
                messages={
                  mapData.errors.length > 0
                    ? mapData.errors
                    : ['تعذر الاتصال بخدمة UrbanOS.']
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
    <div dir="rtl" lang="ar" className="min-h-screen bg-[#070d18] text-slate-100">
      <ProductShell step={step} apiConnected={apiConnected} onNavigate={setStep}>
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
            uoiPairs={mapData.uoiPairs}
            uoiAvailable={mapData.uoiAvailable}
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
            selection={mapSelection}
            spatialLoading={mapData.geoLoading}
            spatialError={mapData.geoError}
            onRetrySpatial={mapData.reload}
            onRoadSelect={(road) => {
              selectRoad(road.road_id)
              selectProject(null)
            }}
            onProjectSelect={(project) => handleSelectProject(project.project_id)}
            onFacilitySelect={() => undefined}
            onDistrictSelect={() => undefined}
            onNavigate={setStep}
          />
        )}
      </ProductShell>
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
