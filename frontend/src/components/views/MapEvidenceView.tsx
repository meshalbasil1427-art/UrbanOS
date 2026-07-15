import { useEffect, useMemo, useRef, useState } from 'react'

import {
  MAP_OSM_ATTRIBUTION_AR,
  MAP_OSM_GEOMETRY_TRUST_AR,
  MAP_DERIVED_POSITION_NOTE_AR,
  MAP_MODEL_TIME_TRUST_AR,
  PROTOTYPE_DATA_BADGE_AR,
  agencyLabelAr,
  districtLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
  uiiBandLabelAr,
} from '../../lib/displayLabels'
import {
  INDEX_UII_TECHNICAL_AR,
  INDEX_UOI_TECHNICAL_AR,
  INDEX_URI_TECHNICAL_AR,
} from '../../lib/mapCopy'
import { isPriorityUriBand } from '../../lib/mapStyles'
import { useLazyProjectDecision } from '../../hooks/useLazyProjectDecision'
import { useLazyRoadDecision } from '../../hooks/useLazyRoadDecision'
import { useLazyUoiAll } from '../../hooks/useLazyUoiAll'
import { STRONG_BANDS, useLazyUoiCandidates } from '../../hooks/useLazyUoiCandidates'
import type { ProductStep } from '../../lib/productSteps'
import type {
  ComplaintResponse,
  DistrictGeoResponse,
  FacilityGeoResponse,
  FacilityResponse,
  MapSelection,
  ProjectGeoResponse,
  ProjectResponse,
  RoadGeoResponse,
  UIIResult,
  URIResult,
} from '../../types/api'
import { MapControls } from '../map/MapControls'
import { MapDecisionHint } from '../map/MapDecisionHint'
import { MapLegend } from '../map/MapLegend'
import { MapView } from '../map/MapView'
import { MapWorkspaceSkeleton } from '../map/MapWorkspaceSkeleton'
import { BeforeYouDigPanel } from '../panels/BeforeYouDigPanel'
import { DecisionDrawer } from '../panels/DecisionDrawer'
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
  spatialLoading: boolean
  spatialError: string | null
  onRoadSelect: (road: RoadGeoResponse) => void
  onProjectSelect: (project: ProjectGeoResponse) => void
  onFacilitySelect: (facility: FacilityGeoResponse) => void
  onDistrictSelect: (district: DistrictGeoResponse) => void
  onClearSelection: () => void
  onNavigate: (step: ProductStep) => void
  onRetrySpatial?: () => void
}

const DEFAULT_VISIBILITY: LayerVisibility = {
  roads: true,
  projects: true,
  facilities: true,
  districts: false,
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
  complaintsByRoadId: _complaintsByRoadId,
  complaintsAvailable: _complaintsAvailable,
  selection,
  spatialLoading,
  spatialError,
  onRoadSelect,
  onProjectSelect,
  onFacilitySelect,
  onDistrictSelect,
  onClearSelection,
  onNavigate,
  onRetrySpatial,
}: MapEvidenceViewProps) {
  const [visibility, setVisibility] = useState(DEFAULT_VISIBILITY)
  const [filters, setFilters] = useState<ProjectFiltersState>(emptyProjectFilters)
  const [localSelection, setLocalSelection] = useState<MapSelection | null>(null)
  const [beforeYouDigOpen, setBeforeYouDigOpen] = useState(false)
  const [overviewToken, setOverviewToken] = useState('initial')
  const [cameraToken, setCameraToken] = useState('')
  const [roadSearch, setRoadSearch] = useState('')
  const [districtFilter, setDistrictFilter] = useState('')
  const [railExpanded, setRailExpanded] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 1400,
  )
  const [methodologyOpen, setMethodologyOpen] = useState(false)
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

  useEffect(() => {
    setLocalSelection(null)
  }, [selection])

  const activeSelection = localSelection ?? selection
  const focusRoadId =
    activeSelection?.type === 'road' ? activeSelection.road.road_id : null
  const selectedRoadIdForFocus =
    activeSelection?.type === 'road'
      ? activeSelection.road.road_id
      : activeSelection?.type === 'project'
        ? activeSelection.project.road_id
        : activeSelection?.type === 'facility'
          ? activeSelection.facility.road_id
          : null

  const selectedProjectId =
    activeSelection?.type === 'project' ? activeSelection.project.project_id : null
  const selectedRoadIdForDecision =
    activeSelection?.type === 'road'
      ? activeSelection.road.road_id
      : beforeYouDigOpen && selectedRoadIdForFocus
        ? selectedRoadIdForFocus
        : null

  const projectDecision = useLazyProjectDecision(selectedProjectId)
  const roadDecision = useLazyRoadDecision(selectedRoadIdForDecision)

  const uoiProjectIds = useMemo(() => {
    if (selectedProjectId) return [selectedProjectId]
    if (!selectedRoadIdForFocus) return null
    const ids = projects
      .filter((project) => project.road_id === selectedRoadIdForFocus)
      .map((project) => project.project_id)
    return ids.length > 0 ? ids : null
  }, [selectedProjectId, selectedRoadIdForFocus, projects])

  const uoiCandidates = useLazyUoiCandidates(uoiProjectIds, 5)

  /** Global coordination metric for the floating strip — independent of
   *  selection, unlike `uoiCandidates` above. Same "strong" definition as
   *  the conflicts view (`STRONG_BANDS`), so the two surfaces agree. */
  const uoiAll = useLazyUoiAll(true)
  const strongCoordinationCount = useMemo(
    () => uoiAll.pairs.filter((pair) => STRONG_BANDS.has(pair.band)).length,
    [uoiAll.pairs],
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

  useEffect(() => {
    if (
      activeSelection?.type === 'project' &&
      !filteredProjects.some(
        (project) => project.project_id === activeSelection.project.project_id,
      )
    ) {
      onClearSelection()
      setLocalSelection(null)
    }
  }, [filteredProjects, activeSelection, onClearSelection])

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
    if (!selectedRoadIdForFocus) return []
    return facilities.filter(
      (facility) => facility.road_id === selectedRoadIdForFocus,
    )
  }, [facilities, selectedRoadIdForFocus])

  const priorityRoads = useMemo(
    () => roads.filter((road) => isPriorityUriBand(uriByRoadId.get(road.road_id)?.band)),
    [roads, uriByRoadId],
  )
  const priorityRoadCount = priorityRoads.length

  const opportunities = uoiCandidates.strongPairs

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

  const sortedRoads = useMemo(() => {
    const query = roadSearch.trim().toLowerCase()
    return [...roads]
      .filter((road) => {
        if (districtFilter && (road.district ?? '') !== districtFilter) {
          return false
        }
        if (!query) return true
        const name = roadNameLabelAr(road.road_name).toLowerCase()
        return (
          name.includes(query) ||
          (road.road_name ?? '').toLowerCase().includes(query)
        )
      })
      .sort((a, b) =>
        roadNameLabelAr(a.road_name).localeCompare(roadNameLabelAr(b.road_name), 'ar'),
      )
  }, [roads, roadSearch, districtFilter])

  const activeFilterCount = countActiveFilters(filters)
  const visibleCounts = {
    roads: visibility.roads ? roads.length : 0,
    projects: visibility.projects ? filteredProjects.length : 0,
    facilities: visibility.facilities ? facilities.length : 0,
    districts: visibility.districts ? districts.length : 0,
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
    setDistrictFilter('')
    setRoadSearch('')
    setRailExpanded(true)
  }

  const handleResetMap = () => {
    onClearSelection()
    setLocalSelection(null)
    setFilters(emptyProjectFilters())
    setRoadSearch('')
    setDistrictFilter('')
    setOverviewToken(`reset-${Date.now()}`)
    setCameraToken('')
  }

  const selectRoadAndFit = (road: RoadGeoResponse) => {
    onRoadSelect(road)
    setLocalSelection({ type: 'road', road })
    bumpCamera(`road-${road.road_id}`)
  }

  const selectProjectAndFit = (project: ProjectGeoResponse) => {
    onProjectSelect(project)
    setLocalSelection({ type: 'project', project })
    bumpCamera(`project-${project.project_id}`)
  }

  const selectFacilityAndFit = (facility: FacilityGeoResponse) => {
    onFacilitySelect(facility)
    setLocalSelection({ type: 'facility', facility })
    bumpCamera(`facility-${facility.facility_id}`)
  }

  const selectDistrictAndFit = (district: DistrictGeoResponse) => {
    onDistrictSelect(district)
    setLocalSelection({ type: 'district', district })
    bumpCamera(`district-${district.district_name}`)
  }

  const selectedRoadForDig = useMemo(() => {
    if (!activeSelection) return null
    if (activeSelection.type === 'road') return activeSelection.road
    if (activeSelection.type === 'project') {
      return roadLookup.get(activeSelection.project.road_id) ?? null
    }
    if (activeSelection.type === 'facility') {
      return roadLookup.get(activeSelection.facility.road_id) ?? null
    }
    return null
  }, [activeSelection, roadLookup])

  const hasAnySpatial =
    roads.length > 0 ||
    projects.length > 0 ||
    facilities.length > 0 ||
    districts.length > 0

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
    <div className={`command-workspace ${activeSelection ? 'has-drawer' : ''}`}>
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
                value={roadSearch}
                onChange={(event) => setRoadSearch(event.target.value)}
                placeholder="اسم الطريق…"
                className="mt-1.5 w-full rounded-lg border border-[rgba(64,130,230,0.3)] bg-[rgba(4,9,20,0.85)] px-2.5 py-2 text-sm text-[var(--urban-text)]"
              />
            </label>

            <label className="block text-xs font-semibold text-[var(--urban-text-muted)]">
              تصفية الحي
              <select
                value={districtFilter}
                onChange={(event) => setDistrictFilter(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[rgba(64,130,230,0.3)] bg-[rgba(4,9,20,0.85)] px-2.5 py-2 text-sm text-[var(--urban-text)]"
              >
                <option value="">كل الأحياء</option>
                {districtOptions.map((name) => (
                  <option key={name} value={name}>
                    {districtLabelAr(name)}
                  </option>
                ))}
              </select>
            </label>

            <ul className="max-h-44 space-y-1 overflow-y-auto">
              {sortedRoads.map((road) => {
                const active = focusRoadId === road.road_id
                const priority = isPriorityUriBand(uriByRoadId.get(road.road_id)?.band)
                return (
                  <li key={road.road_id}>
                    <button
                      type="button"
                      onClick={() => selectRoadAndFit(road)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-right text-sm transition ${
                        active
                          ? 'border-[rgba(75,212,255,0.55)] bg-[rgba(35,136,255,0.16)] text-[var(--urban-text)]'
                          : 'border-[rgba(64,130,230,0.22)] bg-transparent text-[var(--urban-text-muted)] hover:border-[rgba(71,167,255,0.45)]'
                      }`}
                    >
                      <span className="block font-medium">
                        {roadNameLabelAr(road.road_name)}
                      </span>
                      {priority ? (
                        <span
                          className="h-1.5 w-1.5 flex-shrink-0 rounded-full"
                          style={{ background: 'var(--rased-warning)' }}
                          role="img"
                          aria-label="طريق ذو أولوية متابعة"
                          title="طريق ذو أولوية متابعة"
                        />
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>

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
                      {agencyLabelAr(filters.agency, null)}
                    </span>
                  ) : null}
                </div>
              ) : null}
              <ProjectFilters
                filters={filters}
                options={filterOptions}
                onChange={setFilters}
                onReset={() => setFilters(emptyProjectFilters())}
                activeCount={activeFilterCount}
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-[var(--urban-text-muted)]">
                الطبقات
              </p>
              <LayerToggle
                visibility={visibility}
                counts={visibleCounts}
                onChange={setVisibility}
              />
            </div>

            <button
              type="button"
              onClick={handleResetMap}
              className="rounded-xl border border-[rgba(64,130,230,0.35)] px-3 py-2 text-sm text-[var(--urban-text-muted)] hover:text-[var(--urban-text)]"
            >
              إعادة ضبط العرض
            </button>

            <div className="mt-auto space-y-2">
              <button
                type="button"
                className="urban-chip"
                onClick={() => setMethodologyOpen((value) => !value)}
              >
                {PROTOTYPE_DATA_BADGE_AR}
              </button>
              {methodologyOpen ? (
                <div className="rounded-xl border border-[rgba(64,130,230,0.28)] bg-[rgba(8,21,43,0.9)] p-2.5 text-[11px] leading-relaxed text-[var(--urban-text-muted)]">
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

      <div className="kpi-strip" aria-label="مؤشرات تفاعلية لسياق المدينة">
        <button
          type="button"
          className={`kpi-card${visibility.roads ? ' is-active' : ''}`}
          aria-pressed={visibility.roads}
          onClick={() => setVisibility((value) => ({ ...value, roads: !value.roads }))}
        >
          <p className="kpi-card__value">{roads.length}</p>
          <p className="kpi-card__label">طريقًا مشمولًا</p>
        </button>
        <button
          type="button"
          className={`kpi-card${visibility.projects ? ' is-active' : ''}`}
          aria-pressed={visibility.projects}
          onClick={() => setVisibility((value) => ({ ...value, projects: !value.projects }))}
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
            {uoiAll.available ? strongCoordinationCount : '…'}
          </p>
          <p className="kpi-card__label">فرصة تنسيق قوية</p>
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

      <section className="command-map-stage" ref={mapStageRef}>
        {spatialLoading ? (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[rgba(4,9,20,0.55)]">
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
          focusRoadId={focusRoadId}
          relatedProjects={relatedProjects}
          relatedFacilities={relatedFacilities}
          cameraToken={cameraToken}
          overviewToken={overviewToken}
          onRoadSelect={selectRoadAndFit}
          onProjectSelect={selectProjectAndFit}
          onFacilitySelect={selectFacilityAndFit}
          onDistrictSelect={selectDistrictAndFit}
        />

        {hasAnySpatial ? <MapLegend /> : null}

        <div className="map-end-stack">
          {!activeSelection && hasAnySpatial ? (
            <MapDecisionHint
              onSearchRoad={handlePromptSearchRoad}
              onBrowsePriority={handlePromptBrowsePriority}
            />
          ) : null}
          <MapControls containerRef={mapStageRef} onRecenter={handleRecenterCamera} />
        </div>
      </section>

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
          projectDecision={projectDecision.decision}
          projectDecisionLoading={projectDecision.loading}
          projectDecisionError={projectDecision.error}
          roadDecision={roadDecision.decision}
          roadDecisionLoading={roadDecision.loading}
          roadDecisionError={roadDecision.error}
          opportunities={opportunities}
          uoiLoading={uoiCandidates.loading}
          onBeforeYouDig={() => setBeforeYouDigOpen(true)}
          onClose={() => {
            onClearSelection()
            setLocalSelection(null)
          }}
          onSelectProject={selectProjectAndFit}
        />
      ) : null}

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
        uoiLoading={uoiCandidates.loading}
        uoiAvailable={uoiCandidates.available}
      />
    </div>
  )
}
