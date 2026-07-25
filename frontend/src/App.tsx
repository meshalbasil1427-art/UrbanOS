import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'

import { ProductShell } from './components/layout/ProductShell'
import { WelcomePage } from './components/layout/WelcomePage'
import { ErrorState } from './components/ui/ErrorState'
import { LoadingState } from './components/ui/LoadingState'
import { JudgeJourneyGuide } from './components/panels/JudgeJourneyGuide'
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
import type { CockpitView } from './lib/cockpitUrlState'
import { profileMismatchMessageAr } from './lib/dataProfile'
import {
  JUDGE_JOURNEY_STEPS,
  JUDGE_JOURNEY_STEP_COUNT,
  evaluateJudgePreflight,
} from './lib/judgeJourney'
import type { ProductStep } from './lib/productSteps'
import {
  resolveCockpitCase,
  resolveMapSelectionFromUrl,
} from './lib/resolveCockpitCase'
import { clearTomTomLayerPreference } from './lib/tomTomLayerStorage'
import type {
  DistrictGeoResponse,
  FacilityGeoResponse,
  ProjectGeoResponse,
  RoadGeoResponse,
} from './types/api'

const DeliveryReadinessView = lazy(() =>
  import('./components/views/DeliveryReadinessView').then((module) => ({
    default: module.DeliveryReadinessView,
  })),
)

function ProductApp() {
  const { urlState, navigate } = useCockpitNavigation()
  const mapData = useMapData()

  /* Canonical product flow: Welcome → Operational Overview → Map/case.
   * `view` in the URL makes the current page durable and deep-linkable.
   * With no view and no selection the user is at the Welcome entry; a
   * selection (or judge mode) resolves straight to the Map workspace so
   * canonical case deep links open the case directly. */
  const hasSelection = urlState.selection.kind !== 'neutral'
  const judgeMode = urlState.presentationMode === 'judge'
  const showWelcome = !urlState.view && !hasSelection && !judgeMode
  const step: ProductStep =
    urlState.view ?? (hasSelection || judgeMode ? 'map' : 'overview')

  const navigateToView = useCallback(
    (nextView: CockpitView) => {
      navigate({ ...urlState, view: nextView })
    },
    [navigate, urlState],
  )

  /* The RASED logo returns to the Operational Overview from internal pages. */
  const goToOverview = useCallback(() => {
    navigateToView('overview')
  }, [navigateToView])

  const enterProduct = useCallback(() => {
    navigateToView('overview')
  }, [navigateToView])

  const geo = mapData.geo
  const apiAvailability = mapData.availability.overall
  const apiConnected = apiAvailability === 'available'
  const canRetryConnection =
    mapData.availability.unavailableLayers.length > 0 &&
    !Object.values(mapData.availability.layers).includes('loading')

  /* Backend model context is the actual source of truth for the running data
   * profile — VITE_RASED_DATA_PROFILE is only the frontend build's
   * expectation, never proof of what the server is actually serving. */
  const runtimeDataProfile = mapData.modelContext?.data_profile ?? null
  const profileMismatchMessage = profileMismatchMessageAr(runtimeDataProfile)

  const judgeCoordinationProjectIds = useMemo(() => ['P007', 'P008'] as const, [])
  const judgeCoordinationPair = useLazyUoiPair(judgeCoordinationProjectIds)
  const judgePreflight = useMemo(
    () =>
      evaluateJudgePreflight({
        apiConnected,
        runtimeProfile: runtimeDataProfile,
        profileMismatch: profileMismatchMessage != null,
        hasR003: (geo?.roads ?? []).some((road) => road.road_id === 'R003'),
        hasP007: (geo?.projects ?? []).some((project) => project.project_id === 'P007'),
        hasP008: (geo?.projects ?? []).some((project) => project.project_id === 'P008'),
        coordinationPairAvailable: judgeCoordinationPair.available,
        hasP031: (geo?.projects ?? []).some((project) => project.project_id === 'P031'),
        hasR013: (geo?.roads ?? []).some((road) => road.road_id === 'R013'),
      }),
    [
      apiConnected,
      runtimeDataProfile,
      profileMismatchMessage,
      geo?.roads,
      geo?.projects,
      judgeCoordinationPair.available,
    ],
  )
  const [judgeStepIndex, setJudgeStepIndex] = useState(0)
  const [judgeBlockedReasons, setJudgeBlockedReasons] = useState<string[] | null>(null)

  /* The preflight gate — and the clean-state normalization below — must hold
   * for every way judge mode can become active: the toggle button, a direct
   * `?mode=judge` deep link, or Back/Forward restoring one. A single effect
   * owns both decisions so there is no race between a "block" navigation and
   * a "normalize" navigation landing in the same render pass. It waits for
   * the initial data load to settle first — otherwise a direct deep link
   * would see `apiConnected: false` on the very first render (before any
   * fetch resolves) and get permanently blocked before the real data, which
   * would have passed preflight, ever arrives. The coordination pair is a
   * separate lazy request outside `mapData`'s own load pass, so it is waited
   * on explicitly too — otherwise a fast `mapData` settle could still race
   * ahead of it and block a deep link that would have passed a moment later. */
  useEffect(() => {
    if (!judgeMode || mapData.loading || judgeCoordinationPair.loading) return
    if (!judgePreflight.ok) {
      setJudgeBlockedReasons(judgePreflight.reasonsAr)
      setJudgeStepIndex(0)
      navigate({ ...urlState, presentationMode: undefined }, { replace: true })
      return
    }
    setJudgeBlockedReasons(null)
    setJudgeStepIndex(0)
    navigate(
      {
        ...urlState,
        presentationMode: 'judge',
        selection: { kind: 'neutral' },
        filters: {},
        layers: null,
        evidenceTab: 'summary',
        view: 'overview',
      },
      { replace: true },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [judgeMode, judgePreflight.ok, mapData.loading, judgeCoordinationPair.loading])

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
      /* Selecting a case always resolves to the Map workspace: clearing
       * `view` lets the selection fall through to its natural map view. */
      navigate({
        ...urlState,
        selection,
        filters: { ...urlState.filters, query: undefined },
        view: undefined,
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
        view: 'map',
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
      handleSelectProject(projectId)
    },
    [handleSelectProject],
  )

  const handleOpenOverviewCoordination = useCallback(
    (projectIdA: string, projectIdB: string) => {
      handleSelectCoordination(projectIdA, projectIdB)
    },
    [handleSelectCoordination],
  )

  const handleClearSelection = useCallback(() => {
    /* Clearing a case keeps the user in the Map workspace, not Welcome. */
    navigate({
      ...urlState,
      selection: { kind: 'neutral' },
      filters: { ...urlState.filters, district: undefined },
      evidenceTab: 'summary',
      view: 'map',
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

  /* Demo Reset: returns to /cockpit?view=overview and clears every piece of
   * durable state a judge tour or manual exploration may have accumulated —
   * entity/pair selection, filters, layers, evidence tab, presentation mode,
   * the judge step counter, and session-scoped TomTom layer preferences. */
  const handleResetView = useCallback(() => {
    setJudgeStepIndex(0)
    setJudgeBlockedReasons(null)
    clearTomTomLayerPreference()
    navigate({
      selection: { kind: 'neutral' },
      layers: null,
      filters: {},
      evidenceTab: 'summary',
      presentationMode: undefined,
      view: 'overview',
    })
  }, [navigate])

  const handleJudgeModeToggle = useCallback(() => {
    if (urlState.presentationMode === 'judge') {
      setJudgeStepIndex(0)
      setJudgeBlockedReasons(null)
      navigate({ ...urlState, presentationMode: undefined })
      return
    }
    if (!judgePreflight.ok) {
      setJudgeBlockedReasons(judgePreflight.reasonsAr)
      return
    }
    setJudgeBlockedReasons(null)
    setJudgeStepIndex(0)
    navigate({
      ...urlState,
      presentationMode: 'judge',
      selection: { kind: 'neutral' },
      filters: {},
      layers: null,
      evidenceTab: 'summary',
      view: 'overview',
    })
  }, [navigate, urlState, judgePreflight])

  const applyJudgeStep = useCallback(
    (index: number) => {
      const clamped = Math.min(Math.max(index, 0), JUDGE_JOURNEY_STEP_COUNT - 1)
      setJudgeStepIndex(clamped)
      const step = JUDGE_JOURNEY_STEPS[clamped]
      const base = { ...urlState, presentationMode: 'judge' as const, view: undefined }
      switch (step.id) {
        case 'overview':
          navigate({ ...base, selection: { kind: 'neutral' }, view: 'overview' })
          break
        case 'r003':
          navigate({ ...base, selection: { kind: 'entity', entity: { kind: 'road', id: 'R003' } } })
          break
        case 'coordination':
          navigate({ ...base, selection: { kind: 'pair', projectIds: ['P007', 'P008'] as const } })
          break
        case 'p031':
          navigate({ ...base, selection: { kind: 'entity', entity: { kind: 'project', id: 'P031' } } })
          break
        case 'preExecution':
          navigate({ ...base, selection: { kind: 'entity', entity: { kind: 'road', id: 'R013' } } })
          break
        case 'closing':
          navigate({ ...base, selection: { kind: 'entity', entity: { kind: 'project', id: 'P031' } } })
          break
      }
    },
    [navigate, urlState],
  )

  const handleJudgePrevious = useCallback(() => {
    applyJudgeStep(judgeStepIndex - 1)
  }, [applyJudgeStep, judgeStepIndex])

  const handleJudgeNext = useCallback(() => {
    applyJudgeStep(judgeStepIndex + 1)
  }, [applyJudgeStep, judgeStepIndex])

  const judgeAutoOpenPanel =
    urlState.presentationMode === 'judge'
      ? JUDGE_JOURNEY_STEPS[judgeStepIndex].id === 'preExecution'
        ? 'beforeYouDig'
        : JUDGE_JOURNEY_STEPS[judgeStepIndex].id === 'closing'
          ? 'residentCommunication'
          : null
      : null
  const judgeAutoOpenToken = `${urlState.presentationMode ?? 'off'}-${judgeStepIndex}`

  /* Welcome is a real entry page, independent of backend availability, so it
   * appears immediately at the product entry URL without waiting on data. */
  if (showWelcome) {
    return (
      <div className="urban-app h-full">
        <WelcomePage onEnter={enterProduct} />
      </div>
    )
  }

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
          onNavigate={navigateToView}
          onLogoClick={goToOverview}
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
        onNavigate={navigateToView}
        onLogoClick={goToOverview}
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
            onNavigate={navigateToView}
            onOpenMap={() => navigateToView('map')}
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
            onNavigate={navigateToView}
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
            onNavigate={navigateToView}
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
            onNavigate={navigateToView}
            judgeMode={judgeMode}
            onJudgeModeToggle={handleJudgeModeToggle}
            judgeAutoOpenPanel={judgeAutoOpenPanel}
            judgeAutoOpenToken={judgeAutoOpenToken}
            runtimeDataProfile={runtimeDataProfile}
          />
        )}
      </ProductShell>

      {profileMismatchMessage ? (
        <div className="profile-mismatch-banner" role="alert">
          <p>{profileMismatchMessage}</p>
        </div>
      ) : null}

      {judgeBlockedReasons ? (
        <div className="judge-preflight-banner" role="alert">
          <p>تعذر بدء وضع العرض أمام لجنة التحكيم:</p>
          <ul>
            {judgeBlockedReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          <button type="button" onClick={() => setJudgeBlockedReasons(null)}>
            إغلاق
          </button>
        </div>
      ) : null}

      {judgeMode ? (
        <JudgeJourneyGuide
          stepIndex={judgeStepIndex}
          onPrevious={handleJudgePrevious}
          onNext={handleJudgeNext}
          onSelectStep={applyJudgeStep}
          onEnd={handleResetView}
        />
      ) : null}
    </div>
  )
}

function App() {
  return <ProductApp />
}

export default App
