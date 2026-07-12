import { useEffect, useMemo, useState } from 'react'

import {
  MAP_BEFORE_YOU_DIG_CTA_AR,
  MAP_DERIVED_POSITION_NOTE_AR,
  MAP_DISTRICT_OSM_BOUNDARY_NOTE_AR,
  MAP_MODEL_TIME_TRUST_AR,
  MAP_OSM_ATTRIBUTION_AR,
  MAP_OSM_GEOMETRY_TRUST_AR,
  MAP_ROAD_EMPTY_SPATIAL_AR,
  MAP_TRUST_TITLE_AR,
  agencyLabelAr,
  districtLabelAr,
  facilityTypeLabelAr,
  formatDatasetCountsAr,
  formatProjectDateRange,
  projectStatusLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
  roadTypeLabelAr,
  unavailableLabel,
  uiiBandLabelAr,
  uriBandLabelAr,
  uoiBandLabelAr,
} from '../../lib/displayLabels'
import { decisionFlagLabelAr } from '../../lib/decisionLabels'
import {
  flagBadgeClass,
  uiiBandBadgeStyle,
  uriBandBadgeStyle,
} from '../../lib/mapStyles'
import { useLazyProjectDecision } from '../../hooks/useLazyProjectDecision'
import { useLazyRoadDecision } from '../../hooks/useLazyRoadDecision'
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
  UOIPairResult,
  URIResult,
} from '../../types/api'
import { MapView } from '../map/MapView'
import { BeforeYouDigPanel } from '../panels/BeforeYouDigPanel'
import { ArabicLegend } from '../panels/ArabicLegend'
import { LayerToggle, type LayerVisibility } from '../ui/LayerToggle'
import {
  ProjectFilters,
  emptyProjectFilters,
  type ProjectFiltersState,
} from '../ui/ProjectFilters'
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
  uoiPairs: UOIPairResult[]
  uoiAvailable: boolean
  uoiLoading: boolean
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
  districts: true,
}

const STRONG_UOI_BANDS = new Set(['Strong', 'Critical', 'High'])

function countActiveFilters(filters: ProjectFiltersState): number {
  return [filters.status, filters.projectType, filters.agency, filters.uiiBand].filter(
    Boolean,
  ).length
}

function DecisionFlagsList({
  flags,
  primaryFlag,
  loading,
  error,
}: {
  flags: { flag_type: string; triggered: boolean; explanation: string }[]
  primaryFlag?: string
  loading: boolean
  error: string | null
}) {
  if (loading) {
    return <p className="text-sm text-slate-400">جاري تحميل إشارات القرار…</p>
  }
  if (error) {
    return (
      <p className="text-sm text-amber-200/90">
        إشارات القرار غير متوفرة حاليًا. التفاصيل الأساسية للطريق ما زالت متاحة.
      </p>
    )
  }
  const triggered = flags.filter((flag) => flag.triggered)
  return (
    <div className="space-y-2">
      {primaryFlag ? (
        <span
          className={`inline-block rounded-md px-2.5 py-1 text-xs font-semibold ${flagBadgeClass(primaryFlag)}`}
        >
          {decisionFlagLabelAr(primaryFlag)}
        </span>
      ) : null}
      {triggered.length === 0 ? (
        <p className="text-sm text-slate-500">لا توجد إشارات مفعّلة إضافية.</p>
      ) : (
        triggered.map((flag) => (
          <div
            key={flag.flag_type}
            className="rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2"
          >
            <span
              className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${flagBadgeClass(flag.flag_type)}`}
            >
              {decisionFlagLabelAr(flag.flag_type)}
            </span>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {flag.explanation}
            </p>
          </div>
        ))
      )}
    </div>
  )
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
  uoiPairs,
  uoiAvailable,
  uoiLoading,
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

  const roadLookup = useMemo(
    () => new Map(roads.map((road) => [road.road_id, road])),
    [roads],
  )

  useEffect(() => {
    setLocalSelection(null)
  }, [selection])

  const activeSelection = localSelection ?? selection

  const selectedRoadIdForFocus =
    activeSelection?.type === 'road'
      ? activeSelection.road.road_id
      : activeSelection?.type === 'project'
        ? activeSelection.project.road_id
        : activeSelection?.type === 'facility'
          ? activeSelection.facility.road_id
          : null

  const focusRoadId =
    activeSelection?.type === 'road' ? activeSelection.road.road_id : null

  const selectedProjectId =
    activeSelection?.type === 'project' ? activeSelection.project.project_id : null
  const selectedRoadIdForDecision =
    activeSelection?.type === 'road' ? activeSelection.road.road_id : null

  const projectDecision = useLazyProjectDecision(selectedProjectId)
  const roadDecision = useLazyRoadDecision(selectedRoadIdForDecision)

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
      return true
    })
  }, [projects, filters, uiiByProjectId, projectsById])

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

  const relatedFacilities = useMemo(() => {
    if (!selectedRoadIdForFocus) return []
    return facilities.filter(
      (facility) => facility.road_id === selectedRoadIdForFocus,
    )
  }, [facilities, selectedRoadIdForFocus])

  const visibleCounts = {
    roads: visibility.roads ? roads.length : 0,
    projects: visibility.projects ? filteredProjects.length : 0,
    facilities: visibility.facilities ? facilities.length : 0,
    districts: visibility.districts ? districts.length : 0,
  }

  const strongOpportunities = useMemo(() => {
    if (!uoiAvailable || !selectedRoadIdForFocus) return []
    const relatedIds = new Set(
      projects
        .filter((project) => project.road_id === selectedRoadIdForFocus)
        .map((project) => project.project_id),
    )
    return uoiPairs
      .filter(
        (pair) =>
          STRONG_UOI_BANDS.has(pair.band) &&
          (relatedIds.has(pair.project_id_a) || relatedIds.has(pair.project_id_b)),
      )
      .sort((a, b) => b.final_score - a.final_score)
  }, [uoiAvailable, uoiPairs, projects, selectedRoadIdForFocus])

  const projectOpportunities = useMemo(() => {
    if (!uoiAvailable || !selectedProjectId) return []
    return uoiPairs
      .filter(
        (pair) =>
          STRONG_UOI_BANDS.has(pair.band) &&
          (pair.project_id_a === selectedProjectId ||
            pair.project_id_b === selectedProjectId),
      )
      .sort((a, b) => b.final_score - a.final_score)
  }, [uoiAvailable, uoiPairs, selectedProjectId])

  const sortedRoads = useMemo(() => {
    const query = roadSearch.trim().toLowerCase()
    return [...roads]
      .filter((road) => {
        if (!query) return true
        const name = roadNameLabelAr(road.road_name).toLowerCase()
        return (
          road.road_id.toLowerCase().includes(query) ||
          name.includes(query) ||
          (road.road_name ?? '').toLowerCase().includes(query)
        )
      })
      .sort((a, b) =>
        roadNameLabelAr(a.road_name).localeCompare(
          roadNameLabelAr(b.road_name),
          'ar',
        ),
      )
  }, [roads, roadSearch])

  const bumpCamera = (token: string) => {
    setCameraToken(`${token}-${Date.now()}`)
  }

  const handleResetMap = () => {
    onClearSelection()
    setLocalSelection(null)
    setFilters(emptyProjectFilters())
    setRoadSearch('')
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

  const selectedRoadForDig =
    activeSelection?.type === 'road' ? activeSelection.road : null

  const breadcrumb = (() => {
    if (!activeSelection) return 'لا يوجد اختيار — اختر طريقًا أو مشروعًا من الخريطة'
    if (activeSelection.type === 'road') {
      return `طريق · ${roadNameLabelAr(activeSelection.road.road_name)} · ${activeSelection.road.road_id}`
    }
    if (activeSelection.type === 'project') {
      return `مشروع · ${activeSelection.project.project_id} · ${projectTypeLabelAr(activeSelection.project.project_type)}`
    }
    if (activeSelection.type === 'facility') {
      return `مرفق · ${activeSelection.facility.facility_name ?? activeSelection.facility.facility_id}`
    }
    return `حي · ${districtLabelAr(activeSelection.district.district_name)}`
  })()

  const hasAnySpatial =
    roads.length > 0 ||
    projects.length > 0 ||
    facilities.length > 0 ||
    districts.length > 0

  if (spatialLoading && !hasAnySpatial) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <LoadingState message="جاري تحميل البيانات المكانية..." />
      </div>
    )
  }

  if (spatialError && !hasAnySpatial) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="max-w-lg">
          <ErrorState messages={[spatialError]} onRetry={onRetrySpatial} />
        </div>
      </div>
    )
  }

  const complaintsCount =
    selectedRoadIdForFocus && complaintsAvailable
      ? (complaintsByRoadId.get(selectedRoadIdForFocus)?.length ?? 0)
      : null

  return (
    <div className="mx-auto flex h-full min-h-[calc(100vh-8rem)] max-w-[1600px] flex-col gap-3 p-3 lg:flex-row md:p-4">
      <div className="relative flex min-h-[420px] flex-1 flex-col lg:min-h-0">
        <header className="mb-2 shrink-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-400">
                5 · خريطة القرار التشغيلية
              </p>
              <h1 className="mt-1 text-2xl font-bold text-slate-50">
                {MAP_TRUST_TITLE_AR}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setBeforeYouDigOpen(true)}
              className="rounded-lg border border-amber-600/60 bg-amber-950/40 px-4 py-2 text-sm font-bold text-amber-100 shadow-sm hover:border-amber-500 hover:bg-amber-900/50"
            >
              {MAP_BEFORE_YOU_DIG_CTA_AR}
            </button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {formatDatasetCountsAr({
              roads: roads.length,
              projects: projects.length,
              facilities: facilities.length,
              districts: districts.length,
            })}
            {' · '}
            ظاهر الآن:{' '}
            {formatDatasetCountsAr(visibleCounts)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{breadcrumb}</p>
        </header>

        <div className="mb-2 flex flex-wrap items-center gap-2">
          <LayerToggle
            visibility={visibility}
            counts={visibleCounts}
            onChange={setVisibility}
          />
          <button
            type="button"
            onClick={handleResetMap}
            className="rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-sm text-slate-300 hover:border-slate-500"
          >
            إعادة ضبط الخريطة
          </button>
        </div>

        <div className="relative min-h-[360px] flex-1 overflow-hidden rounded-xl border border-slate-800 bg-[#0b1220]">
          {spatialLoading ? (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#070d18]/70">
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

          {focusRoadId &&
          relatedProjects.length === 0 &&
          relatedFacilities.length === 0 ? (
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 rounded-lg border border-slate-700/60 bg-slate-950/90 px-4 py-3 text-sm text-slate-300 shadow-lg">
              {MAP_ROAD_EMPTY_SPATIAL_AR}
            </div>
          ) : null}
        </div>
      </div>

      <aside className="flex w-full shrink-0 flex-col gap-3 lg:w-[22rem] xl:w-96">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
          <label className="block text-sm font-semibold text-slate-300">
            بحث / اختيار طريق
            <input
              type="search"
              value={roadSearch}
              onChange={(event) => setRoadSearch(event.target.value)}
              placeholder="اسم الطريق أو المعرّف…"
              className="mt-2 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            />
          </label>
          <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto">
            {sortedRoads.map((road) => {
              const isActive = focusRoadId === road.road_id
              return (
                <li key={road.road_id}>
                  <button
                    type="button"
                    onClick={() => selectRoadAndFit(road)}
                    className={`w-full rounded-lg border px-3 py-2 text-right transition ${
                      isActive
                        ? 'border-sky-500/50 bg-sky-950/30 text-sky-100'
                        : 'border-slate-800 bg-slate-950/40 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span className="block text-sm font-medium">
                      {roadNameLabelAr(road.road_name)}
                    </span>
                    <span className="mt-0.5 block font-mono text-[11px] text-slate-500">
                      {road.road_id}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
          <ProjectFilters
            filters={filters}
            options={filterOptions}
            onChange={setFilters}
            onReset={() => setFilters(emptyProjectFilters())}
            activeCount={countActiveFilters(filters)}
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          {!activeSelection ? (
            <div className="space-y-3">
              <p className="text-base font-semibold text-slate-100">لا يوجد اختيار</p>
              <p className="text-sm leading-relaxed text-slate-400">
                انقر طريقًا أو مشروعًا أو مرفقًا أو حيًا على الخريطة لعرض سياق القرار في
                هذا اللوح. التفاصيل لا تُعرض في نوافذ منبثقة صغيرة.
              </p>
              <button
                type="button"
                onClick={() => setBeforeYouDigOpen(true)}
                className="w-full rounded-lg border border-amber-700/50 bg-amber-950/30 px-3 py-2 text-sm font-semibold text-amber-100"
              >
                {MAP_BEFORE_YOU_DIG_CTA_AR}
              </button>
            </div>
          ) : null}

          {activeSelection?.type === 'road' ? (
            <div className="space-y-4">
              <div>
                <p className="text-lg font-bold text-slate-50">
                  {roadNameLabelAr(activeSelection.road.road_name)}
                </p>
                <p className="font-mono text-xs text-slate-500">
                  {activeSelection.road.road_id}
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  {districtLabelAr(activeSelection.road.district)} ·{' '}
                  {roadTypeLabelAr(activeSelection.road.road_type)}
                </p>
              </div>
              {(() => {
                const uri = uriByRoadId.get(activeSelection.road.road_id)
                return uri ? (
                  <span
                    className="inline-block rounded-md px-2.5 py-1 text-xs font-semibold text-white"
                    style={uriBandBadgeStyle(uri.band)}
                  >
                    URI {uri.final_score} · {uriBandLabelAr(uri.band)}
                  </span>
                ) : (
                  <p className="text-sm text-slate-500">{unavailableLabel()}</p>
                )
              })()}
              <div>
                <p className="text-sm font-semibold text-slate-300">إشارات قرار الطريق</p>
                <div className="mt-2">
                  <DecisionFlagsList
                    flags={roadDecision.decision?.flags ?? []}
                    primaryFlag={roadDecision.decision?.primary_flag}
                    loading={roadDecision.loading}
                    error={roadDecision.error}
                  />
                </div>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-300">
                  المشاريع المرتبطة ({relatedProjects.length})
                </p>
                <ul className="mt-2 space-y-1">
                  {relatedProjects.map((project) => (
                    <li key={project.project_id}>
                      <button
                        type="button"
                        onClick={() => selectProjectAndFit(project)}
                        className="w-full rounded-md border border-slate-800 px-2 py-1.5 text-right text-sm text-slate-300 hover:border-slate-600"
                      >
                        {project.project_id} · {projectTypeLabelAr(project.project_type)}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-300">
                  المرافق المرتبطة ({relatedFacilities.length})
                </p>
                <ul className="mt-2 space-y-1 text-sm text-slate-300">
                  {relatedFacilities.map((facility) => (
                    <li key={facility.facility_id}>
                      {facility.facility_name ?? facility.facility_id}
                    </li>
                  ))}
                </ul>
              </div>
              {complaintsCount != null ? (
                <p className="text-sm text-slate-400">
                  الشكاوى المرتبطة: {complaintsCount}
                </p>
              ) : null}
              <div>
                <p className="text-sm font-semibold text-slate-300">
                  أقوى فرص التنسيق (UOI)
                </p>
                {uoiLoading ? (
                  <p className="mt-2 text-sm text-slate-400">
                    جاري تحميل معلومات التنسيق…
                  </p>
                ) : strongOpportunities.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-500">
                    لا توجد فرص قوية مرتجعة حاليًا.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1 text-sm text-violet-200">
                    {strongOpportunities.slice(0, 4).map((pair) => (
                      <li key={`${pair.project_id_a}-${pair.project_id_b}`}>
                        {pair.project_id_a} ↔ {pair.project_id_b} · {pair.final_score}{' '}
                        · {uoiBandLabelAr(pair.band)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <button
                type="button"
                onClick={() => setBeforeYouDigOpen(true)}
                className="w-full rounded-lg border border-amber-600/60 bg-amber-950/40 px-3 py-2.5 text-sm font-bold text-amber-100"
              >
                {MAP_BEFORE_YOU_DIG_CTA_AR}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('roadFile')}
                className="w-full rounded-lg border border-sky-700/50 bg-sky-950/25 px-3 py-2 text-sm text-sky-200"
              >
                فتح ملف الشارع
              </button>
            </div>
          ) : null}

          {activeSelection?.type === 'project' ? (
            <div className="space-y-4">
              {(() => {
                const project = activeSelection.project
                const uii = uiiByProjectId.get(project.project_id)
                const operational = projectsById.get(project.project_id)
                const linkedRoad = roadLookup.get(project.road_id)
                const relatedSensitive = facilities.filter(
                  (facility) =>
                    facility.road_id === project.road_id &&
                    ['hospital', 'school', 'fire_station', 'police'].includes(
                      facility.facility_type ?? '',
                    ),
                )
                return (
                  <>
                    <div>
                      <p className="text-lg font-bold text-slate-50">
                        {projectTypeLabelAr(project.project_type)}
                      </p>
                      <p className="font-mono text-xs text-slate-500">
                        {project.project_id}
                      </p>
                      <p className="mt-1 text-sm text-slate-400">
                        {roadNameLabelAr(linkedRoad?.road_name)} · {project.road_id}
                      </p>
                    </div>
                    <dl className="space-y-1 text-sm">
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">الجهة</dt>
                        <dd>
                          {agencyLabelAr(
                            operational?.agency ?? null,
                            project.project_type,
                          )}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">الحالة</dt>
                        <dd>{projectStatusLabelAr(project.status)}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">الفترة</dt>
                        <dd>
                          {formatProjectDateRange(
                            operational?.planned_start,
                            operational?.planned_end,
                          )}
                        </dd>
                      </div>
                    </dl>
                    {uii ? (
                      <span
                        className="inline-block rounded-md px-2.5 py-1 text-xs font-semibold text-white"
                        style={uiiBandBadgeStyle(uii.band)}
                      >
                        UII {uii.final_score} · {uiiBandLabelAr(uii.band)}
                      </span>
                    ) : (
                      <p className="text-sm text-slate-500">{unavailableLabel()}</p>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-slate-300">
                        إشارات قرار المشروع
                      </p>
                      <div className="mt-2">
                        <DecisionFlagsList
                          flags={projectDecision.decision?.flags ?? []}
                          primaryFlag={projectDecision.decision?.primary_flag}
                          loading={projectDecision.loading}
                          error={projectDecision.error}
                        />
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-300">
                        أقوى فرصة تنسيق
                      </p>
                      {uoiLoading ? (
                        <p className="mt-2 text-sm text-slate-400">
                          جاري تحميل معلومات التنسيق…
                        </p>
                      ) : projectOpportunities[0] ? (
                        <p className="mt-2 text-sm text-violet-200">
                          {projectOpportunities[0].project_id_a} ↔{' '}
                          {projectOpportunities[0].project_id_b} · UOI{' '}
                          {projectOpportunities[0].final_score} ·{' '}
                          {uoiBandLabelAr(projectOpportunities[0].band)}
                        </p>
                      ) : (
                        <p className="mt-2 text-sm text-slate-500">
                          لا توجد فرصة قوية مرتجعة لهذا المشروع.
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-300">
                        مرافق حساسة مرتبطة
                      </p>
                      <ul className="mt-2 space-y-1 text-sm text-slate-300">
                        {relatedSensitive.length === 0 ? (
                          <li className="text-slate-500">لا توجد في النطاق الحالي.</li>
                        ) : (
                          relatedSensitive.map((facility) => (
                            <li key={facility.facility_id}>
                              {facility.facility_name} ·{' '}
                              {facilityTypeLabelAr(facility.facility_type)}
                            </li>
                          ))
                        )}
                      </ul>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-500">
                      {MAP_DERIVED_POSITION_NOTE_AR}
                    </p>
                  </>
                )
              })()}
            </div>
          ) : null}

          {activeSelection?.type === 'facility' ? (
            <div className="space-y-3">
              <p className="text-lg font-bold text-slate-50">
                {activeSelection.facility.facility_name ??
                  activeSelection.facility.facility_id}
              </p>
              <p className="font-mono text-xs text-slate-500">
                {activeSelection.facility.facility_id}
              </p>
              <p className="text-sm text-slate-300">
                {facilityTypeLabelAr(activeSelection.facility.facility_type)}
              </p>
              <p className="text-sm text-slate-400">
                الطريق:{' '}
                {roadNameLabelAr(
                  roadLookup.get(activeSelection.facility.road_id)?.road_name,
                )}{' '}
                · {activeSelection.facility.road_id}
              </p>
              <p className="text-sm text-slate-400">
                المسافة النموذجية:{' '}
                {facilitiesById.get(activeSelection.facility.facility_id)
                  ?.distance_m != null
                  ? `${facilitiesById.get(activeSelection.facility.facility_id)!.distance_m} م`
                  : unavailableLabel()}
              </p>
              <p className="text-xs leading-relaxed text-slate-500">
                {MAP_DERIVED_POSITION_NOTE_AR}
              </p>
            </div>
          ) : null}

          {activeSelection?.type === 'district' ? (
            <div className="space-y-3">
              <p className="text-lg font-bold text-slate-50">
                {districtLabelAr(activeSelection.district.district_name)}
              </p>
              <p className="text-sm leading-relaxed text-slate-400">
                {MAP_DISTRICT_OSM_BOUNDARY_NOTE_AR}
              </p>
              <p className="text-xs text-slate-500">{MAP_OSM_GEOMETRY_TRUST_AR}</p>
            </div>
          ) : null}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-xs leading-relaxed text-slate-400">
          <p>{MAP_OSM_GEOMETRY_TRUST_AR}</p>
          <p className="mt-2">{MAP_DERIVED_POSITION_NOTE_AR}</p>
          <p className="mt-2">{MAP_MODEL_TIME_TRUST_AR}</p>
          <p className="mt-2">{MAP_OSM_ATTRIBUTION_AR}</p>
        </div>

        <ArabicLegend />
      </aside>

      <BeforeYouDigPanel
        open={beforeYouDigOpen}
        onClose={() => setBeforeYouDigOpen(false)}
        selectedRoad={selectedRoadForDig}
        uri={
          selectedRoadForDig
            ? (uriByRoadId.get(selectedRoadForDig.road_id) ?? null)
            : null
        }
        roadDecision={
          selectedRoadForDig ? roadDecision.decision : null
        }
        relatedProjects={
          selectedRoadForDig ? relatedProjects : []
        }
        relatedFacilities={
          selectedRoadForDig ? relatedFacilities : []
        }
        strongOpportunities={
          selectedRoadForDig ? strongOpportunities : []
        }
        uoiLoading={uoiLoading}
        uoiAvailable={uoiAvailable}
      />
    </div>
  )
}
