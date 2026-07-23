import { lazy, Suspense, useCallback, useMemo, useState } from 'react'

import { ProductShell } from './components/layout/ProductShell'
import { WelcomeLayer } from './components/layout/WelcomeLayer'
import { ErrorState } from './components/ui/ErrorState'
import { LoadingState } from './components/ui/LoadingState'
import { MapEvidenceView } from './components/views/MapEvidenceView'
import { ProjectConflictsView } from './components/views/ProjectConflictsView'
import { ProjectTrafficImpactView } from './components/views/ProjectTrafficImpactView'
import { RoadFileView } from './components/views/RoadFileView'
import { StageOverviewView } from './components/views/StageOverviewView'
import type { LayerVisibility } from './components/ui/LayerToggle'
import type { ProjectFiltersState } from './components/ui/ProjectFilters'
import { useCockpitNavigation } from './hooks/useCockpitNavigation'
import { useLazyProjectDecision } from './hooks/useLazyProjectDecision'
import { useLazyRoadDecision } from './hooks/useLazyRoadDecision'
import { useLazyUoiPair } from './hooks/useLazyUoiPair'
import { useMapData } from './hooks/useMapData'
import type {
  CockpitUrlSelection,
  CockpitUrlState,
} from './lib/cockpitUrlState'
import {
  layersFromVisibility,
  visibilityFromUrl,
} from './lib/cockpitViewState'
import type { ProductStep } from './lib/productSteps'
import {
  resolveCockpitCase,
  resolveMapSelectionFromUrl,
} from './lib/resolveCockpitCase'
import type {
  DistrictGeoResponse,
  FacilityGeoResponse,
  ProjectGeoResponse,
  RoadGeoResponse,
} from './types/api'

const WELCOME_DISMISSED_KEY = 'rased.welcome.dismissed'
const DeliveryReadinessView = lazy(() =>
  import('./components/views/DeliveryReadinessView').then((module) => ({
    default: module.DeliveryReadinessView,
  })),
)

function ProductApp() {
  const { urlState, navigate } = useCockpitNavigation()
  const mapData = useMapData()
  /* The map workspace is the product's front door — every other step is a
   * supporting page reached through the rail, not the entry experience. */
  const [step, setStep] = useState<ProductStep>('map')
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

  const urlMapSelection = useMemo(
    () => resolveMapSelectionFromUrl(urlState, geo),
    [geo, urlState],
  )
  const roadDecision = useLazyRoadDecision(
    urlMapSelection?.type === 'road' ? urlMapSelection.road.road_id : null,
  )
  const projectDecisionId = useMemo(() => {
    if (urlMapSelection?.type === 'project') return urlMapSelection.project.project_id
    if (urlMapSelection?.type !== 'road') return null
    let highestProjectId: string | null = null
    let highestScore = Number.NEGATIVE_INFINITY
    for (const project of geo?.projects ?? []) {
      if (project.road_id !== urlMapSelection.road.road_id) continue
      const score = mapData.uiiByProjectId.get(project.project_id)?.final_score
      if (score != null && score > highestScore) {
        highestScore = score
        highestProjectId = project.project_id
      }
    }
    return highestProjectId
  }, [geo?.projects, mapData.uiiByProjectId, urlMapSelection])
  const projectDecision = useLazyProjectDecision(projectDecisionId)
  const coordinationProjectIds =
    urlState.selection.kind === 'pair' ? urlState.selection.projectIds : null
  const focusedUoi = useLazyUoiPair(coordinationProjectIds)

  const cockpitCase = resolveCockpitCase({
    urlState,
    geo,
    geoLoading: mapData.geoLoading,
    geoError: mapData.geoError,
    layers: mapData.availability.layers,
    uriByRoadId: mapData.uriByRoadId,
    uiiByProjectId: mapData.uiiByProjectId,
    modelReferenceDate: mapData.modelReferenceDate,
    roadDecision,
    projectDecision,
    uoi: focusedUoi,
  })
  const selectedRoadId =
    urlMapSelection?.type === 'road'
      ? urlMapSelection.road.road_id
      : urlMapSelection?.type === 'project'
        ? urlMapSelection.project.road_id
        : urlMapSelection?.type === 'facility'
          ? urlMapSelection.facility.road_id
          : null
  const selectedProjectId =
    urlMapSelection?.type === 'project' ? urlMapSelection.project.project_id : null

  const filterVocabulary = useMemo(() => {
    const statuses = new Set<string>()
    const projectTypes = new Set<string>()
    const agencies = new Set<string>()
    const uiiBands = new Set<string>()
    const districts = new Set<string>()
    for (const project of geo?.projects ?? []) {
      if (project.status) statuses.add(project.status)
      if (project.project_type) projectTypes.add(project.project_type)
    }
    for (const project of mapData.projectsById.values()) {
      if (project.agency) agencies.add(project.agency)
    }
    for (const uii of mapData.uiiByProjectId.values()) {
      if (uii.band) uiiBands.add(uii.band)
    }
    for (const road of geo?.roads ?? []) {
      if (road.district) districts.add(road.district)
    }
    return { statuses, projectTypes, agencies, uiiBands, districts }
  }, [geo, mapData.projectsById, mapData.uiiByProjectId])

  const {
    status: urlStatus,
    projectType: urlProjectType,
    agency: urlAgency,
    uiiBand: urlUiiBand,
  } = urlState.filters
  const filters = useMemo<ProjectFiltersState>(
    () => ({
      status: filterVocabulary.statuses.has(urlStatus ?? '')
        ? (urlStatus ?? '')
        : '',
      projectType: filterVocabulary.projectTypes.has(
        urlProjectType ?? '',
      )
        ? (urlProjectType ?? '')
        : '',
      agency: filterVocabulary.agencies.has(urlAgency ?? '')
        ? (urlAgency ?? '')
        : '',
      uiiBand: filterVocabulary.uiiBands.has(urlUiiBand ?? '')
        ? (urlUiiBand ?? '')
        : '',
    }),
    [
      filterVocabulary,
      urlAgency,
      urlProjectType,
      urlStatus,
      urlUiiBand,
    ],
  )
  const districtFilter = filterVocabulary.districts.has(
    urlState.filters.district ?? '',
  )
    ? (urlState.filters.district ?? '')
    : ''
  const mapSelection = useMemo(() => {
    if (urlMapSelection || !districtFilter) return urlMapSelection
    const district = geo?.districts.find(
      (candidate) => candidate.district_name === districtFilter,
    )
    return district ? { type: 'district' as const, district } : null
  }, [districtFilter, geo?.districts, urlMapSelection])
  const visibility = useMemo(
    () => visibilityFromUrl(urlState.layers),
    [urlState.layers],
  )

  const navigateSelection = useCallback(
    (selection: CockpitUrlSelection) => {
      navigate({
        ...urlState,
        selection,
        filters: { ...urlState.filters, query: undefined },
      })
    },
    [navigate, urlState],
  )

  const handleSelectRoad = useCallback(
    (roadId: string) =>
      navigateSelection({
        kind: 'entity',
        entity: { kind: 'road', id: roadId },
      }),
    [navigateSelection],
  )

  const handleOpenOverviewRoad = useCallback(
    (roadId: string) => {
      setStep('map')
      handleSelectRoad(roadId)
    },
    [handleSelectRoad],
  )

  const handleSelectProject = useCallback(
    (projectId: string) =>
      navigateSelection({
        kind: 'entity',
        entity: { kind: 'project', id: projectId },
      }),
    [navigateSelection],
  )

  const handleSelectFacility = useCallback(
    (facility: FacilityGeoResponse) =>
      navigateSelection({
        kind: 'entity',
        entity: { kind: 'facility', id: facility.facility_id },
      }),
    [navigateSelection],
  )

  const handleSelectDistrict = useCallback(
    (district: DistrictGeoResponse) => {
      navigate({
        ...urlState,
        selection: { kind: 'neutral' },
        filters: {
          ...urlState.filters,
          district: district.district_name,
        },
        evidenceTab: 'summary',
      })
    },
    [navigate, urlState],
  )

  const handleMapRoadSelect = useCallback(
    (road: RoadGeoResponse) => handleSelectRoad(road.road_id),
    [handleSelectRoad],
  )

  const handleMapProjectSelect = useCallback(
    (project: ProjectGeoResponse) => handleSelectProject(project.project_id),
    [handleSelectProject],
  )

  const handleSelectCoordination = useCallback(
    (projectIdA: string, projectIdB: string) =>
      navigateSelection({
        kind: 'pair',
        projectIds: [projectIdA, projectIdB].sort() as [string, string],
      }),
    [navigateSelection],
  )

  const handleOpenOverviewProject = useCallback(
    (projectId: string) => {
      setStep('map')
      handleSelectProject(projectId)
    },
    [handleSelectProject],
  )

  const handleOpenOverviewCoordination = useCallback(
    (projectIdA: string, projectIdB: string) => {
      setStep('map')
      handleSelectCoordination(projectIdA, projectIdB)
    },
    [handleSelectCoordination],
  )

  const handleClearSelection = useCallback(() => {
    navigate({
      ...urlState,
      selection: { kind: 'neutral' },
      filters: { ...urlState.filters, district: undefined },
      evidenceTab: 'summary',
    })
  }, [navigate, urlState])

  const replaceUrlState = useCallback(
    (nextState: CockpitUrlState) => {
      navigate(nextState, { replace: true })
    },
    [navigate],
  )

  const handleFiltersChange = useCallback(
    (nextFilters: ProjectFiltersState) => {
      replaceUrlState({
        ...urlState,
        filters: {
          ...urlState.filters,
          status: nextFilters.status || undefined,
          projectType: nextFilters.projectType || undefined,
          agency: nextFilters.agency || undefined,
          uiiBand: nextFilters.uiiBand || undefined,
        },
      })
    },
    [replaceUrlState, urlState],
  )

  const handleVisibilityChange = useCallback(
    (nextVisibility: LayerVisibility) => {
      replaceUrlState({
        ...urlState,
        layers: layersFromVisibility(nextVisibility),
      })
    },
    [replaceUrlState, urlState],
  )

  const handleQueryChange = useCallback(
    (query: string) => {
      replaceUrlState({
        ...urlState,
        filters: { ...urlState.filters, query: query || undefined },
      })
    },
    [replaceUrlState, urlState],
  )

  const handleDistrictFilterChange = useCallback(
    (district: string) => {
      replaceUrlState({
        ...urlState,
        filters: { ...urlState.filters, district: district || undefined },
      })
    },
    [replaceUrlState, urlState],
  )

  const handleEvidenceTabChange = useCallback(
    (evidenceTab: CockpitUrlState['evidenceTab']) => {
      replaceUrlState({ ...urlState, evidenceTab })
    },
    [replaceUrlState, urlState],
  )

  const handleSearchReset = useCallback(() => {
    replaceUrlState({
      ...urlState,
      filters: {
        ...urlState.filters,
        district: undefined,
        query: undefined,
      },
    })
  }, [replaceUrlState, urlState])

  const handleResetView = useCallback(() => {
    navigate({
      ...urlState,
      selection: { kind: 'neutral' },
      filters: {},
      evidenceTab: 'summary',
      presentationMode: undefined,
    })
  }, [navigate, urlState])

  const handleJudgeModeToggle = useCallback(() => {
    navigate({
      ...urlState,
      presentationMode: urlState.presentationMode === 'judge' ? undefined : 'judge',
    })
  }, [navigate, urlState])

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
                  cockpitCase.status === 'error'
                    ? [cockpitCase.message]
                    : mapData.errors.length > 0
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
            roads={geo.roads}
            projects={geo.projects}
            uriByRoadId={mapData.uriByRoadId}
            uiiByProjectId={mapData.uiiByProjectId}
            onNavigate={setStep}
            onOpenPriorityRoad={handleOpenOverviewRoad}
            onOpenProject={handleOpenOverviewProject}
            onOpenCoordination={handleOpenOverviewCoordination}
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
            projectDecision={projectDecision}
            onSelectProject={handleSelectProject}
            onNavigate={setStep}
          />
        ) : step === 'readiness' ? (
          <Suspense fallback={<LoadingState />}>
            <DeliveryReadinessView apiConnected={apiConnected} counts={geo.counts} />
          </Suspense>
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
            cockpitCase={cockpitCase}
            visibility={visibility}
            filters={filters}
            query={urlState.filters.query ?? ''}
            districtFilter={districtFilter}
            evidenceTab={urlState.evidenceTab}
            projectDecision={projectDecision}
            roadDecision={roadDecision}
            uoiAll={focusedUoi}
            spatialLoading={mapData.geoLoading}
            spatialError={mapData.geoError}
            onRetrySpatial={mapData.reload}
            onRoadSelect={handleMapRoadSelect}
            onProjectSelect={handleMapProjectSelect}
            onCoordinationSelect={handleSelectCoordination}
            onFacilitySelect={handleSelectFacility}
            onDistrictSelect={handleSelectDistrict}
            onClearSelection={handleClearSelection}
            onVisibilityChange={handleVisibilityChange}
            onFiltersChange={handleFiltersChange}
            onQueryChange={handleQueryChange}
            onDistrictFilterChange={handleDistrictFilterChange}
            onEvidenceTabChange={handleEvidenceTabChange}
            onSearchReset={handleSearchReset}
            onResetView={handleResetView}
            onNavigate={setStep}
            judgeMode={urlState.presentationMode === 'judge'}
            onJudgeModeToggle={handleJudgeModeToggle}
          />
        )}
      </ProductShell>

      {!welcomeDismissed ? <WelcomeLayer onDismiss={dismissWelcome} /> : null}
    </div>
  )
}

function App() {
  return <ProductApp />
}

export default App
