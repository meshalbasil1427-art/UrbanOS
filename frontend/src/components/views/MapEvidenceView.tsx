import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  MAP_OSM_ATTRIBUTION_AR,
  MAP_OSM_GEOMETRY_TRUST_AR,
  MAP_DERIVED_POSITION_NOTE_AR,
  MAP_MODEL_TIME_TRUST_AR,
  PROTOTYPE_DATA_BADGE_AR,
  agencyLabelAr,
  districtLabelAr,
  projectTypeLabelAr,
  uiiBandLabelAr,
} from '../../lib/displayLabels'
import {
  INDEX_UII_TECHNICAL_AR,
  INDEX_UOI_TECHNICAL_AR,
  INDEX_URI_TECHNICAL_AR,
} from '../../lib/mapCopy'
import { isPriorityUriBand } from '../../lib/mapStyles'
import { STRONG_BANDS, useLazyUoiCandidates } from '../../hooks/useLazyUoiCandidates'
import { useLazyUoiPair } from '../../hooks/useLazyUoiPair'
import { useTomTomEvidence } from '../../hooks/useTomTomEvidence'
import { calculateProjectImpactZone } from '../../lib/projectImpactZone'
import { isExtendedDemoRuntime, type DataProfile } from '../../lib/dataProfile'
import { readTomTomLayers, writeTomTomLayers } from '../../lib/tomTomLayerStorage'
import type { JudgeAutoOpenPanel } from '../../lib/judgeJourney'
import type { CockpitEvidenceTab } from '../../lib/cockpitUrlState'
import type { ProductStep } from '../../lib/productSteps'
import type {
  ComplaintResponse,
  DistrictGeoResponse,
  FacilityGeoResponse,
  FacilityResponse,
  MapSelection,
  ProjectGeoResponse,
  ProjectDecisionInsight,
  ProjectResponse,
  RoadDecisionInsight,
  RoadGeoResponse,
  UIIResult,
  UOIPairResult,
  URIResult,
} from '../../types/api'
import type { CockpitCase } from '../../types/cockpitCase'
import type { MunicipalMapMode, TomTomVisualLayerState } from '../../types/mapDecision'
import { CockpitEntityList } from '../map/CockpitEntityList'
import { MapControls } from '../map/MapControls'
import { MapDecisionHint } from '../map/MapDecisionHint'
import { MapLegend } from '../map/MapLegend'
import { MapView } from '../map/MapView'
import { MapWorkspaceSkeleton } from '../map/MapWorkspaceSkeleton'
import { BeforeYouDigPanel } from '../panels/BeforeYouDigPanel'
import { CockpitCaseNotice } from '../panels/CockpitCaseNotice'
import { CaseSummaryBar } from '../panels/CaseSummaryBar'
import { DecisionDrawer } from '../panels/DecisionDrawer'
import { ResidentCommunicationPanel } from '../panels/ResidentCommunicationPanel'
import { LayerToggle, type LayerVisibility } from '../ui/LayerToggle'
import {
  ProjectFilters,
  emptyProjectFilters,
  type ProjectFiltersState,
} from '../ui/ProjectFilters'
import { Button } from '../ui/Button'
import { ErrorState } from '../ui/ErrorState'
import { LoadingState } from '../ui/LoadingState'

interface MapEvidenceViewProps {
  roads: RoadGeoResponse[]
  projects: ProjectGeoResponse[]
  facilities: FacilityGeoResponse[]
  districts: DistrictGeoResponse[]
  uriByRoadId: Map<string, URIResult>
  uiiByProjectId: Map<string, UIIResult>
  projectsById: Map<string, ProjectResponse>
  facilitiesById: Map<string, FacilityResponse>
  complaintsByRoadId: Map<string, ComplaintResponse[]>
  complaintsAvailable: boolean
  selection: MapSelection | null
  cockpitCase: CockpitCase
  visibility: LayerVisibility
  filters: ProjectFiltersState
  query: string
  districtFilter: string
  evidenceTab: CockpitEvidenceTab
  projectDecision: {
    decision: ProjectDecisionInsight | null
    loading: boolean
    error: string | null
  }
  roadDecision: {
    decision: RoadDecisionInsight | null
    loading: boolean
    error: string | null
  }
  uoiAll: {
    pairs: UOIPairResult[]
    available: boolean
    loading: boolean
    error: string | null
  }
  spatialLoading: boolean
  spatialError: string | null
  onRoadSelect: (road: RoadGeoResponse) => void
  onProjectSelect: (project: ProjectGeoResponse) => void
  onCoordinationSelect: (projectIdA: string, projectIdB: string) => void
  onFacilitySelect: (facility: FacilityGeoResponse) => void
  onDistrictSelect: (district: DistrictGeoResponse) => void
  onClearSelection: () => void
  onVisibilityChange: (visibility: LayerVisibility) => void
  onFiltersChange: (filters: ProjectFiltersState) => void
  onQueryChange: (query: string) => void
  onDistrictFilterChange: (district: string) => void
  onEvidenceTabChange: (tab: CockpitEvidenceTab) => void
  onSearchReset: () => void
  onResetView: () => void
  onNavigate: (step: ProductStep) => void
  judgeMode: boolean
  onJudgeModeToggle: () => void
  /** Set by the judge journey when the current step should auto-open a drawer. */
  judgeAutoOpenPanel?: JudgeAutoOpenPanel
  /** Changes on every step visit (even repeats) so the effect can re-fire. */
  judgeAutoOpenToken?: string
  /** Actual backend data profile — the runtime source of truth for coverage badges. */
  runtimeDataProfile: DataProfile | null
  onRetrySpatial?: () => void
}

function countActiveFilters(filters: ProjectFiltersState): number {
  return [filters.status, filters.projectType, filters.agency, filters.uiiBand].filter(
    Boolean,
  ).length
}

export function MapEvidenceView({
  roads,
  projects,
  facilities,
  districts,
  uriByRoadId,
  uiiByProjectId,
  projectsById,
  facilitiesById,
  complaintsByRoadId,
  complaintsAvailable,
  selection,
  cockpitCase,
  visibility,
  filters,
  query,
  districtFilter,
  evidenceTab,
  projectDecision,
  roadDecision,
  uoiAll,
  spatialLoading,
  spatialError,
  onRoadSelect,
  onProjectSelect,
  onCoordinationSelect,
  onFacilitySelect,
  onDistrictSelect,
  onClearSelection,
  onVisibilityChange,
  onFiltersChange,
  onQueryChange,
  onDistrictFilterChange,
  onEvidenceTabChange,
  onSearchReset,
  onResetView,
  onNavigate,
  judgeMode,
  onJudgeModeToggle,
  judgeAutoOpenPanel,
  judgeAutoOpenToken,
  runtimeDataProfile,
  onRetrySpatial,
}: MapEvidenceViewProps) {
  const [beforeYouDigOpen, setBeforeYouDigOpen] = useState(false)
  const [residentCommunicationOpen, setResidentCommunicationOpen] = useState(false)
  const [tomTomLayers, setTomTomLayers] = useState<TomTomVisualLayerState>(readTomTomLayers)
  const [overviewToken, setOverviewToken] = useState('initial')
  const [cameraToken, setCameraToken] = useState('')
  const [railExpanded, setRailExpanded] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 1700,
  )
  const mapStageRef = useRef<HTMLDivElement>(null)
  const roadSearchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 1366) {
        setRailExpanded(false)
      }
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const roadLookup = useMemo(
    () => new Map(roads.map((road) => [road.road_id, road])),
    [roads],
  )

  const activeSelection = selection
  const selectedRoadIdForFocus =
    activeSelection?.type === 'road'
      ? activeSelection.road.road_id
      : activeSelection?.type === 'project'
        ? activeSelection.project.road_id
        : activeSelection?.type === 'facility'
          ? activeSelection.facility.road_id
        : null

  const coordinationContext = useMemo(() => {
    if (
      (cockpitCase.status !== 'ready' && cockpitCase.status !== 'partial') ||
      cockpitCase.value.kind !== 'coordination'
    ) {
      return null
    }
    const [projectIdA, projectIdB] = cockpitCase.value.projectIds
    const projectA = projects.find((project) => project.project_id === projectIdA)
    const projectB = projects.find((project) => project.project_id === projectIdB)
    if (!projectA || !projectB) return null
    return {
      projects: [projectA, projectB] as const,
      labels: cockpitCase.value.projectLabelsAr,
      score: cockpitCase.value.evidence.uoi?.score,
      band: cockpitCase.value.evidence.uoi?.band,
    }
  }, [cockpitCase, projects])

  const selectedProjectId =
    activeSelection?.type === 'project' ? activeSelection.project.project_id : null

  const uoiProjectIds = useMemo(() => {
    // Coordination and road cases already have a focused pair request below.
    // Candidate fan-out is reserved for a single selected project, where the
    // user has explicitly asked to discover alternatives.
    if (coordinationContext) return null
    if (selectedProjectId) return [selectedProjectId]
    return null
  }, [coordinationContext, selectedProjectId])

  const uoiCandidates = useLazyUoiCandidates(uoiProjectIds, 5)
  const leadRoadPair = useMemo((): readonly [string, string] | null => {
    if (!selectedRoadIdForFocus) return null
    const ids = projects
      .filter((project) => project.road_id === selectedRoadIdForFocus)
      .map((project) => project.project_id)
      .sort()
    return ids.length >= 2 ? [ids[0], ids[1]] : null
  }, [projects, selectedRoadIdForFocus])
  const leadRoadUoi = useLazyUoiPair(leadRoadPair)

  /** Merge focused and exploratory results before deriving case metrics. */
  const visibleUoiPairs = useMemo(() => {
    const pairs = [...uoiAll.pairs, ...leadRoadUoi.pairs, ...uoiCandidates.pairs]
    const unique = new Map<string, (typeof pairs)[number]>()
    for (const pair of pairs) {
      unique.set([pair.project_id_a, pair.project_id_b].sort().join('|'), pair)
    }
    return [...unique.values()]
  }, [leadRoadUoi.pairs, uoiAll.pairs, uoiCandidates.pairs])
  const strongCoordinationCount = useMemo(
    () => visibleUoiPairs.filter((pair) => STRONG_BANDS.has(pair.band)).length,
    [visibleUoiPairs],
  )

  const filterOptions = useMemo(() => {
    const statuses = new Set<string>()
    const projectTypes = new Set<string>()
    const agencies = new Set<string>()
    for (const project of projects) {
      if (project.status) statuses.add(project.status)
      if (project.project_type) projectTypes.add(project.project_type)
      const operational = projectsById.get(project.project_id)
      if (operational?.agency) agencies.add(operational.agency)
    }
    return {
      statuses: [...statuses].sort(),
      projectTypes: [...projectTypes].sort(),
      agencies: [...agencies].sort(),
    }
  }, [projects, projectsById])

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const uii = uiiByProjectId.get(project.project_id)
      const operational = projectsById.get(project.project_id)
      if (filters.status && project.status !== filters.status) return false
      if (filters.projectType && project.project_type !== filters.projectType) {
        return false
      }
      if (filters.agency && operational?.agency !== filters.agency) return false
      if (filters.uiiBand && uii?.band !== filters.uiiBand) return false
      if (districtFilter) {
        const road = roadLookup.get(project.road_id)
        if ((road?.district ?? '') !== districtFilter) return false
      }
      return true
    })
  }, [projects, filters, uiiByProjectId, projectsById, districtFilter, roadLookup])

  const relatedProjects = useMemo(() => {
    if (!selectedRoadIdForFocus) return []
    return filteredProjects.filter(
      (project) => project.road_id === selectedRoadIdForFocus,
    )
  }, [filteredProjects, selectedRoadIdForFocus])

  const roadContextProjects = useMemo(() => {
    if (!selectedRoadIdForFocus) return []
    return projects.filter(
      (project) => project.road_id === selectedRoadIdForFocus,
    )
  }, [projects, selectedRoadIdForFocus])

  const relatedFacilities = useMemo(() => {
    const roadId = selectedRoadIdForFocus ?? coordinationContext?.projects[0].road_id
    if (!roadId) return []
    return facilities.filter(
      (facility) => facility.road_id === roadId,
    )
  }, [facilities, selectedRoadIdForFocus, coordinationContext])

  const selectedCoordinationPair = useMemo(() => {
    if (!coordinationContext) return null
    const ids = new Set(coordinationContext.projects.map((project) => project.project_id))
    return uoiAll.pairs.find((pair) => ids.has(pair.project_id_a) && ids.has(pair.project_id_b)) ?? null
  }, [coordinationContext, uoiAll.pairs])

  const priorityRoads = useMemo(
    () => roads.filter((road) => isPriorityUriBand(uriByRoadId.get(road.road_id)?.band)),
    [roads, uriByRoadId],
  )
  const priorityRoadCount = priorityRoads.length

  const opportunities = visibleUoiPairs.filter((pair) => STRONG_BANDS.has(pair.band))
  const uoiAvailable = uoiCandidates.available || leadRoadUoi.available || uoiAll.available
  const uoiLoading = !uoiAvailable && (uoiCandidates.loading || leadRoadUoi.loading || uoiAll.loading)

  const districtOptions = useMemo(() => {
    const names = new Set<string>()
    for (const road of roads) {
      if (road.district) names.add(road.district)
    }
    for (const district of districts) {
      if (district.district_name) names.add(district.district_name)
    }
    return [...names].sort((a, b) => a.localeCompare(b, 'ar'))
  }, [roads, districts])

  const activeFilterCount = countActiveFilters(filters)
  const visibleCounts = {
    roads: visibility.roads ? roads.length : 0,
    projects: visibility.projects ? filteredProjects.length : 0,
    facilities: visibility.facilities ? facilities.length : 0,
    districts: visibility.districts ? districts.length : 0,
  }
  // The layer toggle must never conflate "hidden" with "no data" (CR-025):
  // it always shows the true dataset count, with hidden state communicated
  // by the toggle's own on/off styling and a "مخفاة" label.
  const layerTotalCounts = {
    roads: roads.length,
    projects: filteredProjects.length,
    facilities: facilities.length,
    districts: districts.length,
  }

  const bumpCamera = (token: string) => setCameraToken(`${token}-${Date.now()}`)

  /** Recenter control — re-applies the existing overview fit only; leaves
   *  selection/filters untouched, unlike the full "reset view" action. */
  const handleRecenterCamera = () => setOverviewToken(`recenter-${Date.now()}`)

  /** Empty-selection decision prompt actions — open the existing road
   *  search/filter rail rather than a new search surface (full command
   *  search is Phase 4). */
  const handlePromptSearchRoad = () => {
    setRailExpanded(true)
    requestAnimationFrame(() => roadSearchRef.current?.focus())
  }

  const handlePromptBrowsePriority = () => {
    onSearchReset()
    setRailExpanded(true)
  }

  const handleResetMap = () => {
    onResetView()
    setOverviewToken(`reset-${Date.now()}`)
    setCameraToken('')
  }

  const toggleVisibility = useCallback(
    (layer: keyof LayerVisibility) => {
      onVisibilityChange({ ...visibility, [layer]: !visibility[layer] })
    },
    [onVisibilityChange, visibility],
  )

  const selectRoadAndFit = (road: RoadGeoResponse) => {
    roadSearchRef.current?.blur()
    onRoadSelect(road)
    bumpCamera(`road-${road.road_id}`)
  }

  const selectProjectAndFit = (project: ProjectGeoResponse) => {
    roadSearchRef.current?.blur()
    onProjectSelect(project)
    bumpCamera(`project-${project.project_id}`)
  }

  const selectFacilityAndFit = (facility: FacilityGeoResponse) => {
    roadSearchRef.current?.blur()
    onFacilitySelect(facility)
    bumpCamera(`facility-${facility.facility_id}`)
  }

  const selectDistrictAndFit = (district: DistrictGeoResponse) => {
    onDistrictSelect(district)
    bumpCamera(`district-${district.district_name}`)
  }

  const selectCoordinationAndFit = (pair: UOIPairResult) => {
    onCoordinationSelect(pair.project_id_a, pair.project_id_b)
    bumpCamera(`coordination-${pair.project_id_a}-${pair.project_id_b}`)
  }

  const selectedRoadForDig = useMemo(() => {
    if (!activeSelection && coordinationContext) {
      const roadId = coordinationContext.projects[0].road_id
      return coordinationContext.projects.every((project) => project.road_id === roadId)
        ? roadLookup.get(roadId) ?? null
        : null
    }
    if (!activeSelection) return null
    if (activeSelection.type === 'road') return activeSelection.road
    if (activeSelection.type === 'project') {
      return roadLookup.get(activeSelection.project.road_id) ?? null
    }
    if (activeSelection.type === 'facility') {
      return roadLookup.get(activeSelection.facility.road_id) ?? null
    }
    return null
  }, [activeSelection, roadLookup, coordinationContext])
  const tomTom = useTomTomEvidence(selectedRoadForDig)

  const selectedProject = activeSelection?.type === 'project' ? activeSelection.project : null
  const selectedProjectDecision = selectedProject ? projectDecision.decision : null
  const impactProject = useMemo(() => {
    if (selectedProject) return selectedProject
    if (!selectedRoadForDig) return null
    return roadContextProjects.reduce<ProjectGeoResponse | null>((highest, project) => {
      if (!highest) return project
      return (uiiByProjectId.get(project.project_id)?.final_score ?? -1) >
        (uiiByProjectId.get(highest.project_id)?.final_score ?? -1)
        ? project
        : highest
    }, null)
  }, [roadContextProjects, selectedProject, selectedRoadForDig, uiiByProjectId])
  const publicCommunicationPriority = projectDecision.decision?.flags.some(
    (flag) => flag.flag_type === 'PublicCommunicationPriorityFlag' && flag.triggered,
  ) ?? false
  const impactZone = useMemo(() => {
    if (!impactProject) return null
    const road = roadLookup.get(impactProject.road_id)
    return calculateProjectImpactZone({
      project: impactProject,
      operational: projectsById.get(impactProject.project_id),
      road,
      uii: uiiByProjectId.get(impactProject.project_id),
      uri: road ? uriByRoadId.get(road.road_id) : undefined,
      districts,
      facilities,
      projects,
      liveTraffic: tomTom.evidence.traffic,
      publicCommunicationPriority,
    })
  }, [impactProject, roadLookup, projectsById, uiiByProjectId, uriByRoadId, districts, facilities, projects, tomTom.evidence.traffic, publicCommunicationPriority])
  const mapMode: MunicipalMapMode = residentCommunicationOpen
    ? 'resident-communication'
    : coordinationContext
      ? 'coordination'
      : activeSelection?.type === 'project'
        ? 'selected-project'
        : activeSelection?.type === 'road'
          ? 'selected-road'
          : 'overview'

  const changeTomTomLayers = useCallback((layers: TomTomVisualLayerState) => {
    setTomTomLayers(layers)
    writeTomTomLayers(layers)
  }, [])

  const openBeforeYouDig = useCallback(() => {
    setBeforeYouDigOpen(true)
    if (impactProject) {
      setTomTomLayers((current) => {
        if (current.impactZone) return current
        const next = { ...current, impactZone: true }
        writeTomTomLayers(next)
        return next
      })
    }
  }, [impactProject])

  const openResidentCommunication = useCallback(() => {
    setResidentCommunicationOpen(true)
    setTomTomLayers((current) => {
      if (current.impactZone) return current
      const next = { ...current, impactZone: true }
      writeTomTomLayers(next)
      return next
    })
  }, [])

  useEffect(() => {
    if (!judgeMode) return
    // The judge tour drives exactly one drawer at a time: every step change
    // closes whichever one doesn't belong to the new step before opening the
    // right one, so Previous/Next/step-jump never leaves a stale drawer open.
    if (judgeAutoOpenPanel === 'beforeYouDig') {
      setResidentCommunicationOpen(false)
      openBeforeYouDig()
    } else if (judgeAutoOpenPanel === 'residentCommunication') {
      setBeforeYouDigOpen(false)
      openResidentCommunication()
    } else {
      setBeforeYouDigOpen(false)
      setResidentCommunicationOpen(false)
    }
    // Keyed on the token (not the panel functions) so a revisited step can
    // re-trigger without the effect ever depending on identities that these
    // very calls change — that dependency shape is what caused the loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [judgeAutoOpenToken, judgeMode, judgeAutoOpenPanel])

  const hasAnySpatial =
    roads.length > 0 ||
    projects.length > 0 ||
    facilities.length > 0 ||
    districts.length > 0
  const hasCaseNotice =
    cockpitCase.status === 'loading' ||
    cockpitCase.status === 'unavailable' ||
    cockpitCase.status === 'error' ||
    ((cockpitCase.status === 'ready' || cockpitCase.status === 'partial') &&
      cockpitCase.value.kind === 'coordination')

  if (spatialLoading && !hasAnySpatial) {
    return <MapWorkspaceSkeleton />
  }

  if (spatialError && !hasAnySpatial) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <div className="max-w-lg">
          <ErrorState
            title="تعذر تحميل البيانات المكانية"
            messages={[spatialError]}
            onRetry={onRetrySpatial}
          />
        </div>
      </div>
    )
  }

  return (
    <div
      className={`command-workspace ${
        activeSelection || hasCaseNotice ? 'has-drawer' : ''
      }`}
    >
      <aside className={`control-rail ${railExpanded ? 'is-expanded' : ''}`}>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setRailExpanded((value) => !value)}
          aria-expanded={railExpanded}
        >
          {railExpanded ? 'طيّ التحكم' : 'فتح'}
        </Button>

        {!railExpanded ? (
          <div className="flex flex-col items-center gap-2 text-[10px] text-[var(--urban-text-muted)]">
            <span>بحث</span>
            <span>تصفية</span>
            <span>طبقات</span>
            <span className="tabular-nums">{visibleCounts.projects}</span>
            <Button variant="ghost" size="sm" onClick={handleResetMap}>
              ضبط
            </Button>
          </div>
        ) : (
          <div className="control-rail__scroll">
            <label className="block text-xs font-semibold text-[var(--urban-text-muted)]">
              بحث
              <input
                ref={roadSearchRef}
                type="search"
                value={query}
                onChange={(event) => {
                  onQueryChange(event.target.value)
                }}
                placeholder="طريق أو مشروع أو مرفق…"
                className="mt-1.5 w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface-secondary)] px-2.5 py-2 text-sm text-[var(--urban-text)]"
              />
            </label>

            <label className="block text-xs font-semibold text-[var(--urban-text-muted)]">
              تصفية الحي
              <select
                value={districtFilter}
                onChange={(event) =>
                  onDistrictFilterChange(event.target.value)
                }
                className="mt-1.5 w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface-secondary)] px-2.5 py-2 text-sm text-[var(--urban-text)]"
              >
                <option value="">كل الأحياء</option>
                {districtOptions.map((name) => (
                  <option key={name} value={name}>
                    {districtLabelAr(name)}
                  </option>
                ))}
              </select>
            </label>

            <CockpitEntityList
              roads={roads}
              projects={projects}
              facilities={facilities}
              query={query}
              district={districtFilter}
              selection={activeSelection}
              onRoadSelect={selectRoadAndFit}
              onProjectSelect={selectProjectAndFit}
              onFacilitySelect={selectFacilityAndFit}
            />

            <div>
              <p className="mb-2 text-xs font-semibold text-[var(--urban-text-muted)]">
                تصفية المشاريع
              </p>
              {activeFilterCount > 0 ? (
                <div className="mb-2 flex flex-wrap gap-1">
                  {filters.uiiBand ? (
                    <span className="urban-chip">
                      مستوى أثر المشروع: {uiiBandLabelAr(filters.uiiBand)}
                    </span>
                  ) : null}
                  {filters.status ? (
                    <span className="urban-chip">{filters.status}</span>
                  ) : null}
                  {filters.projectType ? (
                    <span className="urban-chip">
                      {projectTypeLabelAr(filters.projectType)}
                    </span>
                  ) : null}
                  {filters.agency ? (
                    <span className="urban-chip">
                      {agencyLabelAr(filters.agency)}
                    </span>
                  ) : null}
                </div>
              ) : null}
              <ProjectFilters
                filters={filters}
                options={filterOptions}
                onChange={onFiltersChange}
                onReset={() => onFiltersChange(emptyProjectFilters())}
                activeCount={activeFilterCount}
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-[var(--urban-text-muted)]">
                الطبقات
              </p>
              <LayerToggle
                visibility={visibility}
                counts={layerTotalCounts}
                onChange={onVisibilityChange}
              />
            </div>

            <button
              type="button"
              onClick={handleResetMap}
              className="rounded-xl border border-[var(--border-default)] px-3 py-2 text-sm text-[var(--urban-text-muted)] hover:text-[var(--urban-text)]"
            >
              العودة للنظرة التشغيلية
            </button>

            <div className="mt-auto space-y-2">
              <button
                type="button"
                className="urban-chip"
                onClick={() =>
                  onEvidenceTabChange(
                    evidenceTab === 'methodology' ? 'summary' : 'methodology',
                  )
                }
              >
                {PROTOTYPE_DATA_BADGE_AR}
              </button>
              {evidenceTab === 'methodology' ? (
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-2.5 text-[11px] leading-relaxed text-[var(--urban-text-muted)]">
                  <p>{MAP_OSM_GEOMETRY_TRUST_AR}</p>
                  <p className="mt-1.5">{MAP_DERIVED_POSITION_NOTE_AR}</p>
                  <p className="mt-1.5">{MAP_MODEL_TIME_TRUST_AR}</p>
                  <p className="mt-1.5">{INDEX_URI_TECHNICAL_AR}</p>
                  <p className="mt-1">{INDEX_UII_TECHNICAL_AR}</p>
                  <p className="mt-1">{INDEX_UOI_TECHNICAL_AR}</p>
                  <p className="mt-1.5">{MAP_OSM_ATTRIBUTION_AR}</p>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </aside>

      <div className="command-center">
      <header className="workspace-header">
      <CaseSummaryBar
        selection={activeSelection}
        cockpitCase={cockpitCase}
        uriByRoadId={uriByRoadId}
        uiiByProjectId={uiiByProjectId}
        canOpenBeforeYouDig={selectedRoadForDig != null}
        onBeforeYouDig={openBeforeYouDig}
        onReset={handleResetMap}
        judgeMode={judgeMode}
        onJudgeModeToggle={onJudgeModeToggle}
      />
      <div className="kpi-strip" aria-label="مؤشرات تفاعلية لسياق المدينة">
        <button
          type="button"
          className={`kpi-card${visibility.roads ? ' is-active' : ''}`}
          aria-pressed={visibility.roads}
          onClick={() => toggleVisibility('roads')}
        >
          <p className="kpi-card__value">{roads.length}</p>
          <p className="kpi-card__label">طريقًا مشمولًا</p>
        </button>
        <button
          type="button"
          className={`kpi-card${visibility.projects ? ' is-active' : ''}`}
          aria-pressed={visibility.projects}
          onClick={() => toggleVisibility('projects')}
        >
          <p className="kpi-card__value">{projects.length}</p>
          <p className="kpi-card__label">مشروعًا</p>
        </button>
        <button
          type="button"
          className="kpi-card kpi-card--coordination"
          onClick={() => onNavigate('conflicts')}
        >
          <p className="kpi-card__value">
            {uoiCandidates.available ? strongCoordinationCount : 'موجّه'}
          </p>
          <p className="kpi-card__label">تنسيق حسب الحالة</p>
        </button>
        <button
          type="button"
          className="kpi-card kpi-card--priority"
          onClick={() => setRailExpanded(true)}
        >
          <p className="kpi-card__value">{priorityRoadCount}</p>
          <p className="kpi-card__label">طرق ذات أولوية</p>
        </button>
      </div>
      {isExtendedDemoRuntime(runtimeDataProfile) ? (
        <div className="workspace-toolbar">
          <aside className="extended-profile-badge" aria-label="إفصاح نطاق البيانات">
            <strong>نطاق تجريبي موسع</strong>
            <span>
              بيانات المشاريع والمرافق نموذجية لإثبات المفهوم. أدلة الحركة الحية من TomTom تُعرض
              فقط عند نجاح الاتصال الفعلي؛ خلاف ذلك يظهر الوضع الاحتياطي التخطيطي صراحةً.
            </span>
          </aside>
        </div>
      ) : null}
      </header>

      <section className="command-map-stage" ref={mapStageRef}>
        {spatialLoading ? (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[var(--surface-secondary)]">
            <LoadingState message="جاري تحديث الطبقة المكانية..." />
          </div>
        ) : null}

        <MapView
          roads={roads}
          projects={filteredProjects}
          facilities={facilities}
          districts={districts}
          uriByRoadId={uriByRoadId}
          uiiByProjectId={uiiByProjectId}
          visibility={visibility}
          selection={activeSelection}
          focusRoadId={selectedRoadIdForFocus ?? selectedRoadForDig?.road_id ?? null}
          coordinationContext={coordinationContext}
          relatedProjects={relatedProjects}
          relatedFacilities={relatedFacilities}
          routes={tomTom.evidence.routes}
          incidents={tomTom.evidence.incidents}
          mode={mapMode}
          impactZone={impactZone}
          tomTomLayers={tomTomLayers}
          cameraToken={cameraToken}
          overviewToken={overviewToken}
          runtimeDataProfile={runtimeDataProfile}
          onRoadSelect={selectRoadAndFit}
          onProjectSelect={selectProjectAndFit}
          onFacilitySelect={selectFacilityAndFit}
          onDistrictSelect={selectDistrictAndFit}
          onVisibilityChange={onVisibilityChange}
          onTomTomLayersChange={changeTomTomLayers}
        />

        {hasAnySpatial ? (
          <MapLegend
            mode={coordinationContext ? 'coordination' : activeSelection ? 'selection' : 'overview'}
            showFacilities={visibility.facilities && relatedFacilities.length > 0}
            showDistricts={visibility.districts && !activeSelection && !coordinationContext}
            showLiveTraffic={tomTomLayers.traffic}
            showIncidents={tomTomLayers.incidents}
            showImpactZone={tomTomLayers.impactZone && impactZone != null}
          />
        ) : null}

        <div className="map-end-stack">
          {cockpitCase.status === 'neutral' && hasAnySpatial ? (
            <MapDecisionHint
              onSearchRoad={handlePromptSearchRoad}
              onBrowsePriority={handlePromptBrowsePriority}
            />
          ) : null}
          <MapControls containerRef={mapStageRef} onRecenter={handleRecenterCamera} />
        </div>
      </section>
      </div>

      {activeSelection ? (
        <DecisionDrawer
          selection={activeSelection}
          uriByRoadId={uriByRoadId}
          uiiByProjectId={uiiByProjectId}
          projectsById={projectsById}
          facilitiesById={facilitiesById}
          roadLookup={roadLookup}
          relatedProjects={relatedProjects}
          relatedFacilities={relatedFacilities}
          allProjects={projects}
          allFacilities={facilities}
          complaintsByRoadId={complaintsByRoadId}
          uoiPairs={visibleUoiPairs}
          projectDecision={projectDecision.decision}
          projectDecisionLoading={projectDecision.loading}
          projectDecisionError={projectDecision.error}
          roadDecision={roadDecision.decision}
          roadDecisionLoading={roadDecision.loading}
          roadDecisionError={roadDecision.error}
          opportunities={opportunities}
          uoiLoading={uoiLoading}
          liveEvidence={tomTom.evidence}
          onRefreshLiveEvidence={tomTom.refresh}
          impactZone={impactZone}
          impactZoneVisible={tomTomLayers.impactZone}
          onImpactZoneToggle={() => changeTomTomLayers({ ...tomTomLayers, impactZone: !tomTomLayers.impactZone })}
          onResidentCommunication={openResidentCommunication}
          onBeforeYouDig={openBeforeYouDig}
          onClose={onClearSelection}
          onSelectProject={selectProjectAndFit}
          onSelectCoordination={selectCoordinationAndFit}
        />
      ) : null}

      <CockpitCaseNotice
        cockpitCase={cockpitCase}
        onClose={onClearSelection}
        coordinationPair={selectedCoordinationPair}
        projectsById={projectsById}
        roadLookup={roadLookup}
        relatedFacilities={relatedFacilities}
        onBeforeYouDig={selectedRoadForDig ? openBeforeYouDig : undefined}
      />

      <BeforeYouDigPanel
        open={beforeYouDigOpen}
        onClose={() => setBeforeYouDigOpen(false)}
        selectedRoad={selectedRoadForDig}
        uri={
          selectedRoadForDig
            ? (uriByRoadId.get(selectedRoadForDig.road_id) ?? null)
            : null
        }
        roadDecision={selectedRoadForDig ? roadDecision.decision : null}
        relatedProjects={selectedRoadForDig ? roadContextProjects : []}
        relatedFacilities={selectedRoadForDig ? relatedFacilities : []}
        strongOpportunities={selectedRoadForDig ? opportunities : []}
        projectsById={projectsById}
        uiiByProjectId={uiiByProjectId}
        uoiLoading={uoiLoading}
        uoiAvailable={uoiAvailable}
        liveEvidence={tomTom.evidence}
        onRefreshLiveEvidence={tomTom.refresh}
        impactZone={impactZone}
        complaintCount={selectedRoadForDig ? complaintsByRoadId.get(selectedRoadForDig.road_id)?.length ?? null : null}
        complaintsAvailable={complaintsAvailable}
        publicCommunicationPriority={publicCommunicationPriority}
      />
      <ResidentCommunicationPanel
        open={residentCommunicationOpen}
        project={selectedProject}
        operational={selectedProject ? projectsById.get(selectedProject.project_id) : undefined}
        road={selectedProject ? roadLookup.get(selectedProject.road_id) : undefined}
        decision={selectedProjectDecision}
        impactZone={impactZone}
        facilities={facilities}
        onClose={() => setResidentCommunicationOpen(false)}
        onShowImpactZone={() => {
          changeTomTomLayers({ ...tomTomLayers, impactZone: true })
          setResidentCommunicationOpen(false)
        }}
      />
    </div>
  )
}
