import { useEffect, useMemo, useState } from 'react'

import {
  MAP_ROAD_EMPTY_SPATIAL_AR,
  MAP_SPATIAL_PREP_NOTE_AR,
  MAP_TEMPORARY_LAYER_TOGGLE_AR,
  MAP_TEMPORARY_POSITION_BADGE_AR,
  MAP_TRUST_DISCLAIMER_AR,
  MAP_TRUST_TITLE_AR,
  PROTOTYPE_DATA_BADGE_AR,
  districtLabelAr,
  facilityTypeLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
  unavailableLabel,
  uiiBandLabelAr,
  uriBandLabelAr,
} from '../../lib/displayLabels'
import { uiiBandBadgeStyle, uriBandBadgeStyle } from '../../lib/mapStyles'
import type { ProductStep } from '../../lib/productSteps'
import type {
  DistrictGeoResponse,
  FacilityGeoResponse,
  MapSelection,
  ProjectGeoResponse,
  RoadGeoResponse,
  UIIResult,
  URIResult,
} from '../../types/api'
import { MapView } from '../map/MapView'
import { ArabicLegend } from '../panels/ArabicLegend'
import { LayerToggle, type LayerVisibility } from '../ui/LayerToggle'
import { ErrorState } from '../ui/ErrorState'
import { LoadingState } from '../ui/LoadingState'

interface MapEvidenceViewProps {
  roads: RoadGeoResponse[]
  projects: ProjectGeoResponse[]
  facilities: FacilityGeoResponse[]
  districts: DistrictGeoResponse[]
  uriByRoadId: Map<string, URIResult>
  uiiByProjectId: Map<string, UIIResult>
  selection: MapSelection | null
  /** Spatial/geo loading only — must not wait on UOI or unrelated APIs. */
  spatialLoading: boolean
  spatialError: string | null
  onRoadSelect: (road: RoadGeoResponse) => void
  onProjectSelect: (project: ProjectGeoResponse) => void
  onFacilitySelect: (facility: FacilityGeoResponse) => void
  onDistrictSelect: (district: DistrictGeoResponse) => void
  onNavigate: (step: ProductStep) => void
  onRetrySpatial?: () => void
}

const DEFAULT_VISIBILITY: LayerVisibility = {
  projects: true,
  facilities: true,
  districts: true,
}

function TrustBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-md border border-slate-600/60 bg-slate-800/70 px-2 py-0.5 text-[11px] font-medium text-slate-300">
      {label}
    </span>
  )
}

function CompactSummary({
  selection,
  uriByRoadId,
  uiiByProjectId,
  roadLookup,
  relatedProjectCount,
  relatedFacilityCount,
}: {
  selection: MapSelection | null
  uriByRoadId: Map<string, URIResult>
  uiiByProjectId: Map<string, UIIResult>
  roadLookup: Map<string, RoadGeoResponse>
  relatedProjectCount: number
  relatedFacilityCount: number
}) {
  if (!selection) {
    return (
      <p className="text-sm text-slate-500">
        اختر طريقًا من القائمة لمراجعة السياق المرتبط، أو فعّل الطبقة المؤقتة وانقر
        على نقطة نموذجية عند الحاجة للتحقق من التكامل.
      </p>
    )
  }

  if (selection.type === 'road') {
    const uri = uriByRoadId.get(selection.road.road_id)
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-slate-100">
            {roadNameLabelAr(selection.road.road_name)}
          </p>
          <TrustBadge label={PROTOTYPE_DATA_BADGE_AR} />
        </div>
        <p className="font-mono text-xs text-slate-500">{selection.road.road_id}</p>
        <p className="text-xs text-slate-400">{districtLabelAr(selection.road.district)}</p>
        <p className="text-sm text-slate-300">
          المشاريع المرتبطة: {relatedProjectCount} · المرافق المرتبطة:{' '}
          {relatedFacilityCount}
        </p>
        {uri ? (
          <span
            className="inline-block rounded-md px-2 py-0.5 text-xs font-semibold text-white"
            style={uriBandBadgeStyle(uri.band)}
          >
            تصنيف URI {uri.final_score} · {uriBandLabelAr(uri.band)}
          </span>
        ) : (
          <p className="text-xs text-slate-500">{unavailableLabel()}</p>
        )}
      </div>
    )
  }

  if (selection.type === 'project') {
    const uii = uiiByProjectId.get(selection.project.project_id)
    const linkedRoad = roadLookup.get(selection.project.road_id)
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-slate-100">
            {projectTypeLabelAr(selection.project.project_type)}
          </p>
          <TrustBadge label={MAP_TEMPORARY_POSITION_BADGE_AR} />
        </div>
        <p className="font-mono text-xs text-slate-500">{selection.project.project_id}</p>
        <p className="text-xs text-slate-400">
          {roadNameLabelAr(linkedRoad?.road_name)} · {selection.project.road_id}
        </p>
        {uii ? (
          <span
            className="inline-block rounded-md px-2 py-0.5 text-xs font-semibold text-white"
            style={uiiBandBadgeStyle(uii.band)}
          >
            تصنيف UII {uii.final_score} · {uiiBandLabelAr(uii.band)}
          </span>
        ) : (
          <p className="text-xs text-slate-500">{unavailableLabel()}</p>
        )}
      </div>
    )
  }

  if (selection.type === 'facility') {
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-slate-100">
            {selection.facility.facility_name ?? selection.facility.facility_id}
          </p>
          <TrustBadge label={MAP_TEMPORARY_POSITION_BADGE_AR} />
        </div>
        <p className="font-mono text-xs text-slate-500">{selection.facility.facility_id}</p>
        <p className="text-xs text-slate-400">
          {facilityTypeLabelAr(selection.facility.facility_type)} ·{' '}
          {selection.facility.road_id}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-semibold text-slate-100">
          {districtLabelAr(selection.district.district_name)}
        </p>
        <TrustBadge label={MAP_TEMPORARY_POSITION_BADGE_AR} />
      </div>
      <p className="text-xs text-slate-500">حي — نقطة مرجعية مؤقتة قيد المراجعة</p>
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
  selection,
  spatialLoading,
  spatialError,
  onRoadSelect,
  onProjectSelect,
  onFacilitySelect,
  onDistrictSelect,
  onNavigate,
  onRetrySpatial,
}: MapEvidenceViewProps) {
  const [visibility, setVisibility] = useState(DEFAULT_VISIBILITY)
  const [temporaryLayerEnabled, setTemporaryLayerEnabled] = useState(false)
  const [localSelection, setLocalSelection] = useState<MapSelection | null>(null)
  const roadLookup = useMemo(
    () => new Map(roads.map((road) => [road.road_id, road])),
    [roads],
  )

  useEffect(() => {
    setLocalSelection(null)
  }, [selection])

  const activeSelection = localSelection ?? selection

  const selectedRoadIdForContext =
    activeSelection?.type === 'road'
      ? activeSelection.road.road_id
      : activeSelection?.type === 'project'
        ? activeSelection.project.road_id
        : activeSelection?.type === 'facility'
          ? activeSelection.facility.road_id
          : selection?.type === 'road'
            ? selection.road.road_id
            : null

  const relatedProjects = useMemo(() => {
    if (!selectedRoadIdForContext) return []
    return projects.filter((project) => project.road_id === selectedRoadIdForContext)
  }, [projects, selectedRoadIdForContext])

  const relatedFacilities = useMemo(() => {
    if (!selectedRoadIdForContext) return []
    return facilities.filter((facility) => facility.road_id === selectedRoadIdForContext)
  }, [facilities, selectedRoadIdForContext])

  const hasRelatedSpatialPoints =
    relatedProjects.length > 0 || relatedFacilities.length > 0

  const showRoadEmptySpatial =
    temporaryLayerEnabled &&
    selectedRoadIdForContext != null &&
    !hasRelatedSpatialPoints &&
    !spatialLoading

  const hasAnySpatialMarkers =
    projects.length > 0 || facilities.length > 0 || districts.length > 0

  const counts = {
    projects: selectedRoadIdForContext ? relatedProjects.length : projects.length,
    facilities: selectedRoadIdForContext ? relatedFacilities.length : facilities.length,
    districts: districts.length,
  }

  const sortedRoads = useMemo(() => {
    return [...roads].sort((a, b) =>
      roadNameLabelAr(a.road_name).localeCompare(roadNameLabelAr(b.road_name), 'ar'),
    )
  }, [roads])

  if (spatialLoading && !hasAnySpatialMarkers) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <LoadingState message="جاري تحميل البيانات المكانية..." />
      </div>
    )
  }

  if (spatialError && !hasAnySpatialMarkers) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="max-w-lg">
          <ErrorState
            messages={[spatialError]}
            onRetry={onRetrySpatial}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex h-full min-h-[calc(100vh-8rem)] max-w-7xl flex-col gap-4 p-4 lg:flex-row md:p-6">
      <div className="relative flex min-h-[420px] flex-1 flex-col lg:min-h-0">
        <header className="mb-3 shrink-0">
          <p className="text-sm font-semibold text-slate-400">5 · الخريطة المكانية</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-50">{MAP_TRUST_TITLE_AR}</h1>
        </header>

        <div
          role="note"
          className="mb-3 shrink-0 border-r-2 border-sky-700/50 pr-3"
        >
          <p className="text-sm leading-relaxed text-slate-300">{MAP_TRUST_DISCLAIMER_AR}</p>
        </div>

        <p className="mb-3 shrink-0 text-sm leading-relaxed text-slate-400">
          {MAP_SPATIAL_PREP_NOTE_AR}
        </p>

        <div className="relative min-h-[360px] flex-1 overflow-hidden rounded-xl border border-slate-800 bg-[#0b1220]">
          {spatialLoading ? (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#070d18]/70">
              <LoadingState message="جاري تحديث الطبقة المكانية..." />
            </div>
          ) : null}

          <MapView
            projects={projects}
            facilities={facilities}
            districts={districts}
            uiiByProjectId={uiiByProjectId}
            visibility={visibility}
            temporaryLayerEnabled={temporaryLayerEnabled}
            selection={activeSelection}
            focusRoadId={selectedRoadIdForContext}
            relatedProjects={relatedProjects}
            relatedFacilities={relatedFacilities}
            onProjectSelect={(project) => {
              onProjectSelect(project)
              setLocalSelection({ type: 'project', project })
            }}
            onFacilitySelect={(facility) => {
              onFacilitySelect(facility)
              setLocalSelection({ type: 'facility', facility })
            }}
            onDistrictSelect={(district) => {
              onDistrictSelect(district)
              setLocalSelection({ type: 'district', district })
            }}
          />

          {temporaryLayerEnabled ? (
            <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex justify-start">
              <span className="rounded-md border border-amber-700/50 bg-slate-950/90 px-3 py-1.5 text-xs font-medium text-amber-100 shadow-lg">
                {MAP_TEMPORARY_POSITION_BADGE_AR}
              </span>
            </div>
          ) : null}

          {showRoadEmptySpatial ? (
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 rounded-lg border border-amber-800/40 bg-slate-950/90 px-4 py-3 text-sm leading-relaxed text-amber-100/90 shadow-lg">
              {MAP_ROAD_EMPTY_SPATIAL_AR}
            </div>
          ) : null}
        </div>
      </div>

      <aside className="w-full shrink-0 space-y-4 lg:w-80">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <p className="text-sm font-semibold text-slate-400">اختيار الطريق</p>
          <ul className="mt-3 max-h-48 space-y-1.5 overflow-y-auto">
            {sortedRoads.map((road) => {
              const isActive = selectedRoadIdForContext === road.road_id
              return (
                <li key={road.road_id}>
                  <button
                    type="button"
                    onClick={() => {
                      onRoadSelect(road)
                      setLocalSelection({ type: 'road', road })
                    }}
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

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <p className="text-sm font-semibold text-slate-400">السياق المكاني</p>
          <div className="mt-2">
            <CompactSummary
              selection={activeSelection}
              uriByRoadId={uriByRoadId}
              uiiByProjectId={uiiByProjectId}
              roadLookup={roadLookup}
              relatedProjectCount={relatedProjects.length}
              relatedFacilityCount={relatedFacilities.length}
            />
          </div>

          {activeSelection?.type === 'road' ? (
            <button
              type="button"
              onClick={() => onNavigate('roadFile')}
              className="mt-3 w-full rounded-lg border border-sky-700/50 bg-sky-950/25 px-3 py-2 text-sm text-sky-200 hover:border-sky-500/50"
            >
              فتح ملف الشارع
            </button>
          ) : null}
          {activeSelection?.type === 'project' ? (
            <div className="mt-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onNavigate('trafficImpact')}
                className="w-full rounded-lg border border-orange-700/50 bg-orange-950/25 px-3 py-2 text-sm text-orange-200 hover:border-orange-500/50"
              >
                عرض أثر المشروع
              </button>
              <button
                type="button"
                onClick={() => onNavigate('roadFile')}
                className="w-full rounded-lg border border-sky-700/50 bg-sky-950/25 px-3 py-2 text-sm text-sky-200 hover:border-sky-500/50"
              >
                فتح ملف الطريق
              </button>
            </div>
          ) : null}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <p className="mb-3 text-sm font-semibold text-slate-400">طبقات الخريطة</p>
          <LayerToggle
            temporaryLayerEnabled={temporaryLayerEnabled}
            onTemporaryLayerChange={setTemporaryLayerEnabled}
            temporaryLayerLabel={MAP_TEMPORARY_LAYER_TOGGLE_AR}
            visibility={visibility}
            counts={counts}
            onChange={setVisibility}
          />
        </div>

        <ArabicLegend />
      </aside>
    </div>
  )
}
