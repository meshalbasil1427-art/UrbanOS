import { useEffect, useRef } from 'react'

import {
  MAP_BEFORE_YOU_DIG_CTA_AR,
  MAP_PROJECT_POSITION_NOTE_SHORT_AR,
  agencyLabelAr,
  districtLabelAr,
  facilityNameLabelAr,
  facilityTypeLabelAr,
  formatProjectScheduleAr,
  projectStatusLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
  roadTypeLabelAr,
} from '../../lib/displayLabels'
import {
  decisionExplanationAr,
  decisionFlagLabelAr,
  municipalRecommendation,
  roadProposedActionAr,
} from '../../lib/decisionLabels'
import {
  AFFECTED_FACILITIES_TITLE_AR,
  COORDINATE_TOGETHER_TITLE_AR,
  COORDINATION_REASON_SHORT_AR,
  INDEX_UII_TECHNICAL_AR,
  INDEX_UOI_TECHNICAL_AR,
  INDEX_URI_TECHNICAL_AR,
  PROJECT_IMPACT_LABEL_AR,
  PROJECTS_ON_ROAD_TITLE_AR,
  PROPOSED_ACTION_TITLE_AR,
  REQUIRED_ACTION_TITLE_AR,
  ROAD_STATUS_TITLE_AR,
  RECOMMENDATION_REASONS_TITLE_AR,
  WHY_RECOMMENDATION_TITLE_AR,
  coordinationOpportunityTitleAr,
  formatCoordinationDegreeAr,
  formatProjectImpactAr,
  formatProjectImpactStatusLineAr,
  formatRoadReliabilityAr,
  formatRoadReliabilityStatusLineAr,
  projectDisplayNameAr,
  resolveProjectDisplayName,
} from '../../lib/mapCopy'
import { flagBadgeClass } from '../../lib/mapStyles'
import { IMPACT_ZONE_DISCLOSURE_AR } from '../../lib/projectImpactZone'
import { TechnicalDetails } from '../ui/TechnicalDetails'
import { LiveTrafficEvidence } from '../traffic/LiveTrafficEvidence'
import type { ProjectImpactZone } from '../../types/mapDecision'
import type { TomTomEvidenceState } from '../../types/tomTom'
import type {
  FacilityGeoResponse,
  FacilityResponse,
  MapSelection,
  ProjectDecisionInsight,
  ProjectGeoResponse,
  ProjectResponse,
  RoadDecisionInsight,
  RoadGeoResponse,
  UIIResult,
  UOIPairResult,
  URIResult,
} from '../../types/api'

interface DecisionDrawerProps {
  selection: MapSelection | null
  uriByRoadId: Map<string, URIResult>
  uiiByProjectId: Map<string, UIIResult>
  projectsById: Map<string, ProjectResponse>
  facilitiesById: Map<string, FacilityResponse>
  roadLookup: Map<string, RoadGeoResponse>
  relatedProjects: ProjectGeoResponse[]
  relatedFacilities: FacilityGeoResponse[]
  allProjects: ProjectGeoResponse[]
  allFacilities: FacilityGeoResponse[]
  complaintsByRoadId: Map<string, unknown[]>
  uoiPairs: UOIPairResult[]
  projectDecision: ProjectDecisionInsight | null
  projectDecisionLoading: boolean
  projectDecisionError: string | null
  roadDecision: RoadDecisionInsight | null
  roadDecisionLoading: boolean
  roadDecisionError: string | null
  opportunities: UOIPairResult[]
  uoiLoading: boolean
  liveEvidence: TomTomEvidenceState
  onRefreshLiveEvidence: () => void
  impactZone: ProjectImpactZone | null
  impactZoneVisible: boolean
  onImpactZoneToggle: () => void
  onResidentCommunication: () => void
  onBeforeYouDig: () => void
  onClose: () => void
  onSelectProject: (project: ProjectGeoResponse) => void
  onSelectCoordination: (pair: UOIPairResult) => void
}

function ReasonList({
  flags,
  primaryFlag,
  loading,
  error,
  uiiScore,
  uriScore,
}: {
  flags: { flag_type: string; triggered: boolean; explanation: string }[]
  primaryFlag?: string
  loading: boolean
  error: string | null
  uiiScore?: number
  uriScore?: number
}) {
  if (loading) {
    return <p className="text-sm text-[var(--urban-text-muted)]">جارٍ تحليل بيانات الطريق...</p>
  }
  if (error) {
    return (
      <p className="text-sm text-[var(--urban-warning)]">
        أسباب التوصية غير متوفرة حاليًا. التفاصيل الأساسية متاحة.
      </p>
    )
  }

  const triggered = flags.filter((flag) => flag.triggered)
  if (triggered.length === 0 && !primaryFlag) {
    return (
      <p className="text-sm text-[var(--urban-text-muted)]">
        لا توجد أسباب إضافية.
      </p>
    )
  }

  const items =
    triggered.length > 0
      ? triggered
      : primaryFlag
        ? [{ flag_type: primaryFlag, triggered: true, explanation: '' }]
        : []

  return (
    <div className="space-y-2">
      {items.map((flag) => {
        const explanation = decisionExplanationAr(flag.flag_type, flag.explanation, {
          uriScore,
          uiiScore,
        })
        return (
          <div
            key={flag.flag_type}
            className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2.5"
          >
            <span
              className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${flagBadgeClass(flag.flag_type)}`}
            >
              {decisionFlagLabelAr(flag.flag_type)}
            </span>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--urban-text-muted)]">
              {explanation}
            </p>
          </div>
        )
      })}
    </div>
  )
}

function OpportunityCard({
  pair,
  projectsById,
  geoProjects,
  onSelect,
}: {
  pair: UOIPairResult
  projectsById: Map<string, ProjectResponse>
  geoProjects: ProjectGeoResponse[]
  onSelect: (pair: UOIPairResult) => void
}) {
  const lookup = new Map<string, { project_type?: string | null }>()
  for (const project of geoProjects) {
    lookup.set(project.project_id, project)
  }
  for (const [id, project] of projectsById) {
    if (!lookup.has(id)) lookup.set(id, project)
  }
  const nameA = resolveProjectDisplayName(pair.project_id_a, lookup)
  const nameB = resolveProjectDisplayName(pair.project_id_b, lookup)

  return (
    <button type="button" onClick={() => onSelect(pair)} className="w-full rounded-xl border border-[rgba(75,212,255,0.35)] bg-[var(--surface-secondary)] px-3 py-3 text-start transition-colors hover:border-[rgba(75,212,255,0.65)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--urban-cyan)]" aria-label={`عرض فرصة التنسيق بين ${nameA} و${nameB} على الخريطة`}>
      <p className="text-sm font-bold text-[var(--urban-text)]">
        {coordinationOpportunityTitleAr(nameA, nameB)}
      </p>
      <p className="mt-2 text-sm text-[var(--urban-cyan)]">
        {formatCoordinationDegreeAr(pair.final_score, pair.band)}
      </p>
      <p className="mt-1.5 text-xs text-[var(--urban-text-muted)]">
        {COORDINATION_REASON_SHORT_AR}
      </p>
      <span className="mt-2 inline-block text-xs font-bold text-[var(--urban-cyan)]">عرض فرصة التنسيق على الخريطة</span>
    </button>
  )
}

export function DecisionDrawer({
  selection,
  uriByRoadId,
  uiiByProjectId,
  projectsById,
  facilitiesById,
  roadLookup,
  relatedProjects,
  relatedFacilities,
  allProjects,
  allFacilities,
  complaintsByRoadId,
  uoiPairs,
  projectDecision,
  projectDecisionLoading,
  projectDecisionError,
  roadDecision,
  roadDecisionLoading,
  roadDecisionError,
  opportunities,
  uoiLoading,
  liveEvidence,
  onRefreshLiveEvidence,
  impactZone,
  impactZoneVisible,
  onImpactZoneToggle,
  onResidentCommunication,
  onBeforeYouDig,
  onClose,
  onSelectProject,
  onSelectCoordination,
}: DecisionDrawerProps) {
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!selection) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selection])

  if (!selection) return null

  return (
    <aside className="decision-drawer" aria-label="تفاصيل الحالة المختارة">
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border-default)] px-4 py-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[var(--urban-cyan)]">
            {selection.type === 'project'
              ? 'مشروع مختار'
              : selection.type === 'road'
                ? 'طريق مختار'
                : selection.type === 'facility'
                  ? 'مرفق مختار'
                  : 'حي مختار'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق تفاصيل الحالة المختارة"
          className="rounded-lg border border-[var(--border-default)] px-2.5 py-1 text-xs text-[var(--urban-text-muted)] hover:text-[var(--urban-text)]"
        >
          إغلاق
        </button>
      </div>

      <div className="decision-drawer__body space-y-4">
        {selection.type === 'project' ? (
          <ProjectBody
            project={selection.project}
            uii={uiiByProjectId.get(selection.project.project_id)}
            operational={projectsById.get(selection.project.project_id)}
            road={roadLookup.get(selection.project.road_id)}
            uri={uriByRoadId.get(selection.project.road_id)}
            decision={projectDecision}
            decisionLoading={projectDecisionLoading}
            decisionError={projectDecisionError}
            opportunities={opportunities}
            uoiLoading={uoiLoading}
            relatedFacilities={relatedFacilities}
            relatedProjects={relatedProjects}
            projectsById={projectsById}
            onSelectCoordination={onSelectCoordination}
            impactZone={impactZone}
            impactZoneVisible={impactZoneVisible}
            onImpactZoneToggle={onImpactZoneToggle}
            onResidentCommunication={onResidentCommunication}
          />
        ) : null}

        {selection.type === 'road' ? (
          <RoadBody
            road={selection.road}
            uri={uriByRoadId.get(selection.road.road_id)}
            decision={roadDecision}
            decisionLoading={roadDecisionLoading}
            decisionError={roadDecisionError}
            relatedProjects={relatedProjects}
            relatedFacilities={relatedFacilities}
            opportunities={opportunities}
            uoiLoading={uoiLoading}
            projectsById={projectsById}
            onSelectProject={onSelectProject}
            onBeforeYouDig={onBeforeYouDig}
            onSelectCoordination={onSelectCoordination}
          />
        ) : null}

        {selection.type === 'facility' ? (
          <FacilityBody
            facility={selection.facility}
            operational={facilitiesById.get(selection.facility.facility_id)}
            road={roadLookup.get(selection.facility.road_id)}
            relatedProjects={relatedProjects}
          />
        ) : null}

        {selection.type === 'district' ? (
          <DistrictBody
            districtName={selection.district.district_name}
            projects={allProjects}
            facilities={allFacilities}
            roadLookup={roadLookup}
            uiiByProjectId={uiiByProjectId}
            projectsById={projectsById}
            complaintsByRoadId={complaintsByRoadId}
            uoiPairs={uoiPairs}
            onSelectProject={onSelectProject}
            onSelectCoordination={onSelectCoordination}
          />
        ) : null}

        {selection.type === 'road' || selection.type === 'project' ? (
          <LiveTrafficEvidence evidence={liveEvidence} onRefresh={onRefreshLiveEvidence} compact />
        ) : null}
      </div>
    </aside>
  )
}

function DistrictBody({
  districtName,
  projects,
  facilities,
  roadLookup,
  uiiByProjectId,
  projectsById,
  complaintsByRoadId,
  uoiPairs,
  onSelectProject,
  onSelectCoordination,
}: {
  districtName: string
  projects: ProjectGeoResponse[]
  facilities: FacilityGeoResponse[]
  roadLookup: Map<string, RoadGeoResponse>
  uiiByProjectId: Map<string, UIIResult>
  projectsById: Map<string, ProjectResponse>
  complaintsByRoadId: Map<string, unknown[]>
  uoiPairs: UOIPairResult[]
  onSelectProject: (project: ProjectGeoResponse) => void
  onSelectCoordination: (pair: UOIPairResult) => void
}) {
  const roadIds = new Set([...roadLookup.values()].filter((road) => road.district === districtName).map((road) => road.road_id))
  const districtProjects = projects.filter((project) => roadIds.has(project.road_id))
  const projectIds = new Set(districtProjects.map((project) => project.project_id))
  const activeCount = districtProjects.filter((project) => ['planned', 'in_progress', 'active'].includes(project.status ?? '')).length
  const priorityProjects = districtProjects.filter((project) => ['High', 'Severe', 'Critical'].includes(uiiByProjectId.get(project.project_id)?.band ?? ''))
  const strongPairs = uoiPairs.filter((pair) => projectIds.has(pair.project_id_a) && projectIds.has(pair.project_id_b) && ['High', 'Strong', 'Very High'].includes(pair.band))
  const complaintCount = [...roadIds].reduce((sum, roadId) => sum + (complaintsByRoadId.get(roadId)?.length ?? 0), 0)
  const facilityCount = facilities.filter((facility) => roadIds.has(facility.road_id)).length
  return (
    <div className="space-y-4">
      <div><p className="text-xs font-semibold text-[var(--urban-cyan)]">ملخص الحي</p><h2 className="mt-1 text-xl font-bold">{districtLabelAr(districtName)}</h2><p className="mt-2 text-xs text-[var(--urban-text-muted)]">حدود نموذجية تقريبية وليست حدودًا بلدية رسمية.</p></div>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg bg-[var(--surface-secondary)] p-2"><dt className="text-xs text-[var(--urban-text-muted)]">المشاريع</dt><dd className="mt-1 tabular-nums font-bold">{districtProjects.length}</dd></div>
        <div className="rounded-lg bg-[var(--surface-secondary)] p-2"><dt className="text-xs text-[var(--urban-text-muted)]">قائمة أو قادمة</dt><dd className="mt-1 tabular-nums font-bold">{activeCount}</dd></div>
        <div className="rounded-lg bg-[var(--surface-secondary)] p-2"><dt className="text-xs text-[var(--urban-text-muted)]">حالات الأولوية</dt><dd className="mt-1 tabular-nums font-bold">{priorityProjects.length}</dd></div>
        <div className="rounded-lg bg-[var(--surface-secondary)] p-2"><dt className="text-xs text-[var(--urban-text-muted)]">فرص تنسيق قوية</dt><dd className="mt-1 tabular-nums font-bold">{strongPairs.length}</dd></div>
        <div className="rounded-lg bg-[var(--surface-secondary)] p-2"><dt className="text-xs text-[var(--urban-text-muted)]">بلاغات نموذجية</dt><dd className="mt-1 tabular-nums font-bold">{complaintCount}</dd></div>
        <div className="rounded-lg bg-[var(--surface-secondary)] p-2"><dt className="text-xs text-[var(--urban-text-muted)]">مرافق حساسة</dt><dd className="mt-1 tabular-nums font-bold">{facilityCount}</dd></div>
      </dl>
      <div className="grid gap-2">
        <button type="button" disabled={priorityProjects.length === 0} onClick={() => priorityProjects[0] && onSelectProject(priorityProjects[0])} className="rounded-lg border border-[var(--brand-primary)] px-3 py-2 text-sm font-bold disabled:opacity-45">عرض مشاريع الأولوية</button>
        <button type="button" disabled={strongPairs.length === 0} onClick={() => strongPairs[0] && onSelectCoordination(strongPairs[0])} className="rounded-lg border border-[var(--brand-primary)] px-3 py-2 text-sm font-bold disabled:opacity-45">عرض فرص التنسيق</button>
      </div>
      <TechnicalDetails><p>مشاريع الحي: {districtProjects.map((project) => resolveProjectDisplayName(project.project_id, projectsById)).join('، ') || 'لا يوجد'}</p></TechnicalDetails>
    </div>
  )
}

function ProjectBody({
  project,
  uii,
  operational,
  road,
  uri,
  decision,
  decisionLoading,
  decisionError,
  opportunities,
  uoiLoading,
  relatedFacilities,
  relatedProjects,
  projectsById,
  onSelectCoordination,
  impactZone,
  impactZoneVisible,
  onImpactZoneToggle,
  onResidentCommunication,
}: {
  project: ProjectGeoResponse
  uii?: UIIResult
  operational?: ProjectResponse
  road?: RoadGeoResponse
  uri?: URIResult
  decision: ProjectDecisionInsight | null
  decisionLoading: boolean
  decisionError: string | null
  opportunities: UOIPairResult[]
  uoiLoading: boolean
  relatedFacilities: FacilityGeoResponse[]
  relatedProjects: ProjectGeoResponse[]
  projectsById: Map<string, ProjectResponse>
  onSelectCoordination: (pair: UOIPairResult) => void
  impactZone: ProjectImpactZone | null
  impactZoneVisible: boolean
  onImpactZoneToggle: () => void
  onResidentCommunication: () => void
}) {
  const schedule = formatProjectScheduleAr(
    operational?.planned_start,
    operational?.planned_end,
  )
  const topOpportunity = opportunities[0]
  const recommendation = municipalRecommendation(decision?.primary_flag)

  return (
    <>
      <div>
        <h2 className="text-xl font-bold leading-snug">
          {projectDisplayNameAr(project.project_type)}
        </h2>
        <p className="mt-2 text-sm text-[var(--urban-text-muted)]">
          {roadNameLabelAr(road?.road_name)}
        </p>
      </div>

      <section className="rounded-xl border border-[var(--border-warning)] bg-[var(--surface-warning)] p-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#a76812]">نطاق التأثر المحتمل</p>
            <p className="mt-1 text-sm font-bold text-[var(--urban-text)]">
              {impactZone ? `${impactZone.extendedRadiusMeters} مترًا · ${impactZone.classification === 'severe' ? 'شديد' : impactZone.classification === 'high' ? 'مرتفع' : impactZone.classification === 'moderate' ? 'متوسط' : 'منخفض'}` : 'غير متوفر لهذه الحالة'}
            </p>
          </div>
          <button type="button" onClick={onImpactZoneToggle} disabled={!impactZone} className="rounded-lg border border-[var(--border-warning)] px-2.5 py-1.5 text-xs font-bold text-[#a76812] disabled:cursor-not-allowed disabled:opacity-45">
            {impactZoneVisible ? 'إخفاء نطاق التأثر' : 'إظهار نطاق التأثر'}
          </button>
        </div>
        {impactZone ? <>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div><dt className="text-[var(--urban-text-muted)]">تأثير مباشر</dt><dd>{impactZone.directRadiusMeters} م</dd></div>
            <div><dt className="text-[var(--urban-text-muted)]">تأثير مرتفع</dt><dd>{impactZone.highRadiusMeters} م</dd></div>
            <div><dt className="text-[var(--urban-text-muted)]">الأحياء</dt><dd>{impactZone.affectedDistrictIds.length || 'غير متوفر'}</dd></div>
            <div><dt className="text-[var(--urban-text-muted)]">المرافق الحساسة</dt><dd>{impactZone.affectedFacilityIds.length}</dd></div>
          </dl>
          <details className="mt-3 text-xs text-[var(--urban-text-muted)]"><summary className="cursor-pointer font-semibold text-[var(--urban-text)]">لماذا هذا الحجم؟</summary><ul className="mt-2 space-y-1">{impactZone.contributingFactors.map((factor) => <li key={factor.key}>{factor.arabicLabel}: {factor.explanation}</li>)}</ul></details>
          <p className="mt-3 text-[11px] leading-relaxed text-[var(--urban-text-muted)]">{IMPACT_ZONE_DISCLOSURE_AR}</p>
        </> : null}
      </section>

      <button type="button" onClick={onResidentCommunication} className="w-full rounded-xl border border-[var(--brand-primary)] bg-[var(--brand-soft)] px-3 py-3 text-right text-sm font-bold text-[var(--urban-cyan)] hover:border-[var(--brand-primary)] focus-visible:outline-2 focus-visible:outline-[var(--urban-cyan)]">
        فتح التواصل الاستباقي مع السكان
      </button>

      <div className="rounded-xl border border-[rgba(75,212,255,0.35)] bg-[var(--surface-secondary)] px-3 py-3">
        <p className="text-xs font-semibold text-[var(--urban-cyan)]">
          {REQUIRED_ACTION_TITLE_AR}
        </p>
        <p className="mt-1 text-base font-bold text-[var(--urban-text)]">
          {recommendation}
        </p>
      </div>

      <div>
        <p className="text-xs font-semibold text-[var(--urban-text-muted)]">
          {PROJECT_IMPACT_LABEL_AR}
        </p>
        <p className="mt-1 text-sm font-bold text-[var(--urban-text)]">
          {formatProjectImpactAr(uii?.final_score)}
        </p>
        {uii ? (
          <p className="mt-1 text-xs text-[var(--urban-text-muted)]">
            {formatProjectImpactStatusLineAr(uii.band)}
          </p>
        ) : null}
      </div>

      <div>
        <p className="text-xs font-semibold text-[var(--urban-text-muted)]">
          {ROAD_STATUS_TITLE_AR}
        </p>
        <p className="mt-1 text-sm text-[var(--urban-text)]">
          {formatRoadReliabilityAr(uri?.final_score)}
        </p>
        <p className="mt-1 text-sm text-[var(--urban-text-muted)]">
          {formatRoadReliabilityStatusLineAr(uri?.final_score)}
        </p>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold">{RECOMMENDATION_REASONS_TITLE_AR}</p>
        <ReasonList
          flags={decision?.flags ?? []}
          primaryFlag={decision?.primary_flag}
          loading={decisionLoading}
          error={decisionError}
          uiiScore={uii?.final_score}
          uriScore={uri?.final_score}
        />
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold">أقوى فرصة تنسيق</p>
        {uoiLoading ? (
          <p className="text-sm text-[var(--urban-text-muted)]">
            جاري تحميل فرص التنسيق…
          </p>
        ) : topOpportunity ? (
          <OpportunityCard
            pair={topOpportunity}
            projectsById={projectsById}
            geoProjects={relatedProjects}
            onSelect={onSelectCoordination}
          />
        ) : (
          <p className="text-sm text-[var(--urban-text-muted)]">
            لا توجد فرصة تنسيق مرتفعة مرتجعة لهذا المشروع.
          </p>
        )}
      </div>

      <div>
        <p className="text-sm font-semibold">{AFFECTED_FACILITIES_TITLE_AR}</p>
        <ul className="mt-2 space-y-1 text-sm text-[var(--urban-text-muted)]">
          {relatedFacilities.length === 0 ? (
            <li>لا توجد مرافق متأثرة في النطاق الحالي.</li>
          ) : (
            relatedFacilities.map((facility) => (
              <li key={facility.facility_id}>
                {facilityNameLabelAr(facility.facility_name)} ·{' '}
                {facilityTypeLabelAr(facility.facility_type)}
              </li>
            ))
          )}
        </ul>
      </div>

      <dl className="space-y-1.5 text-sm">
        <p className="text-sm font-semibold text-[var(--urban-text)]">
          تفاصيل المشروع
        </p>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--urban-text-muted)]">الجهة</dt>
          <dd>
            {agencyLabelAr(operational?.agency ?? null, project.project_type)}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--urban-text-muted)]">الحالة</dt>
          <dd>{projectStatusLabelAr(project.status)}</dd>
        </div>
        <div className="text-[var(--urban-text-muted)]">{schedule.startLabel}</div>
        <div className="text-[var(--urban-text-muted)]">{schedule.endLabel}</div>
        <div className="text-[var(--urban-text-muted)]">{schedule.durationLabel}</div>
      </dl>

      <p className="text-xs leading-relaxed text-[var(--urban-text-muted)]">
        {MAP_PROJECT_POSITION_NOTE_SHORT_AR}
      </p>

      <TechnicalDetails>
        <p>المرجع الداخلي للمشروع: {project.project_id}</p>
        <p>المرجع الداخلي للطريق: {project.road_id}</p>
        {decision?.primary_flag ? (
          <p>سبب التوصية: {decisionFlagLabelAr(decision.primary_flag)}</p>
        ) : null}
        <p>{INDEX_UII_TECHNICAL_AR}</p>
        <p>{INDEX_URI_TECHNICAL_AR}</p>
        <p>{INDEX_UOI_TECHNICAL_AR}</p>
      </TechnicalDetails>
    </>
  )
}

function RoadBody({
  road,
  uri,
  decision,
  decisionLoading,
  decisionError,
  relatedProjects,
  relatedFacilities,
  opportunities,
  uoiLoading,
  projectsById,
  onSelectProject,
  onBeforeYouDig,
  onSelectCoordination,
}: {
  road: RoadGeoResponse
  uri?: URIResult
  decision: RoadDecisionInsight | null
  decisionLoading: boolean
  decisionError: string | null
  relatedProjects: ProjectGeoResponse[]
  relatedFacilities: FacilityGeoResponse[]
  opportunities: UOIPairResult[]
  uoiLoading: boolean
  projectsById: Map<string, ProjectResponse>
  onSelectProject: (project: ProjectGeoResponse) => void
  onBeforeYouDig: () => void
  onSelectCoordination: (pair: UOIPairResult) => void
}) {
  return (
    <>
      <div>
        <h2 className="text-xl font-bold">{roadNameLabelAr(road.road_name)}</h2>
        <p className="mt-2 text-sm text-[var(--urban-text-muted)]">
          {districtLabelAr(road.district)} · {roadTypeLabelAr(road.road_type)}
        </p>
      </div>

      <div>
        <p className="text-sm font-semibold">{ROAD_STATUS_TITLE_AR}</p>
        <p className="mt-1 text-sm text-[var(--urban-text)]">
          {formatRoadReliabilityAr(uri?.final_score)}
        </p>
        <p className="mt-1 text-sm text-[var(--urban-text-muted)]">
          {formatRoadReliabilityStatusLineAr(uri?.final_score)}
        </p>
      </div>

      <div className="rounded-xl border border-[rgba(75,212,255,0.35)] bg-[var(--surface-secondary)] px-3 py-3">
        <p className="text-xs font-semibold text-[var(--urban-cyan)]">
          {PROPOSED_ACTION_TITLE_AR}
        </p>
        <p className="mt-1 text-base font-bold text-[var(--urban-text)]">
          {roadProposedActionAr(decision?.primary_flag)}
        </p>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold">{WHY_RECOMMENDATION_TITLE_AR}</p>
        <ReasonList
          flags={decision?.flags ?? []}
          primaryFlag={decision?.primary_flag}
          loading={decisionLoading}
          error={decisionError}
          uriScore={uri?.final_score}
        />
      </div>

      <div>
        <p className="text-sm font-semibold">
          {PROJECTS_ON_ROAD_TITLE_AR} ({relatedProjects.length})
        </p>
        <ul className="mt-2 space-y-1">
          {relatedProjects.length === 0 ? (
            <li className="text-sm text-[var(--urban-text-muted)]">
              لا توجد مشاريع قائمة على هذا الطريق.
            </li>
          ) : (
            relatedProjects.map((project) => (
              <li key={project.project_id}>
                <button
                  type="button"
                  onClick={() => onSelectProject(project)}
                  className="w-full rounded-lg border border-[var(--border-default)] px-2.5 py-1.5 text-right text-sm text-[var(--urban-text)] hover:border-[rgba(75,212,255,0.45)]"
                >
                  {projectTypeLabelAr(project.project_type)}
                </button>
              </li>
            ))
          )}
        </ul>
      </div>

      <div>
        <p className="text-sm font-semibold">
          {AFFECTED_FACILITIES_TITLE_AR} ({relatedFacilities.length})
        </p>
        <ul className="mt-2 space-y-1 text-sm text-[var(--urban-text-muted)]">
          {relatedFacilities.length === 0 ? (
            <li>لا توجد مرافق متأثرة في النطاق الحالي.</li>
          ) : (
            relatedFacilities.map((facility) => (
              <li key={facility.facility_id}>
                {facilityNameLabelAr(facility.facility_name)}
              </li>
            ))
          )}
        </ul>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold">{COORDINATE_TOGETHER_TITLE_AR}</p>
        {uoiLoading ? (
          <p className="text-sm text-[var(--urban-text-muted)]">
            جاري تحميل فرص التنسيق…
          </p>
        ) : opportunities.length === 0 ? (
          <p className="text-sm text-[var(--urban-text-muted)]">
            لا توجد فرص تنسيق مرتفعة مرتجعة حاليًا.
          </p>
        ) : (
          <div className="space-y-2">
            {opportunities.slice(0, 4).map((pair) => (
              <OpportunityCard
                key={`${pair.project_id_a}-${pair.project_id_b}`}
                pair={pair}
                projectsById={projectsById}
                geoProjects={relatedProjects}
                onSelect={onSelectCoordination}
              />
            ))}
          </div>
        )}
      </div>

      <button type="button" className="urban-cta" onClick={onBeforeYouDig}>
        {MAP_BEFORE_YOU_DIG_CTA_AR}
      </button>

      <TechnicalDetails>
        <p>المرجع الداخلي للطريق: {road.road_id}</p>
        {decision?.primary_flag ? (
          <p>سبب التوصية: {decisionFlagLabelAr(decision.primary_flag)}</p>
        ) : null}
        {opportunities.slice(0, 4).map((pair) => (
          <p key={`${pair.project_id_a}-${pair.project_id_b}`}>
            مرجع فرصة التنسيق: {pair.project_id_a} · {pair.project_id_b}
          </p>
        ))}
        <p>{INDEX_URI_TECHNICAL_AR}</p>
        <p>{INDEX_UOI_TECHNICAL_AR}</p>
      </TechnicalDetails>
    </>
  )
}

function FacilityBody({
  facility,
  operational,
  road,
  relatedProjects,
}: {
  facility: FacilityGeoResponse
  operational?: FacilityResponse
  road?: RoadGeoResponse
  relatedProjects: ProjectGeoResponse[]
}) {
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold">
        {facilityNameLabelAr(facility.facility_name)}
      </h2>
      <p className="text-sm">{facilityTypeLabelAr(facility.facility_type)}</p>
      <p className="text-sm text-[var(--urban-text-muted)]">
        الطريق المرتبط: {roadNameLabelAr(road?.road_name)}
      </p>
      <div>
        <p className="text-sm font-semibold">المشاريع القريبة أو المؤثرة</p>
        <ul className="mt-2 space-y-1 text-sm text-[var(--urban-text-muted)]">
          {relatedProjects.length === 0 ? (
            <li>لا توجد مشاريع مؤثرة مرتبطة بهذا المرفق في النطاق الحالي.</li>
          ) : (
            relatedProjects.map((project) => (
              <li key={project.project_id}>
                {projectDisplayNameAr(project.project_type)}
              </li>
            ))
          )}
        </ul>
      </div>
      {operational?.distance_m != null ? (
        <p className="text-sm text-[var(--urban-text-muted)]">
          المسافة النموذجية: {operational.distance_m} م
        </p>
      ) : null}
      <p className="text-xs text-[var(--urban-text-muted)]">
        {MAP_PROJECT_POSITION_NOTE_SHORT_AR}
      </p>
      <TechnicalDetails>
        <p>المرجع الداخلي للمرفق: {facility.facility_id}</p>
        <p>المرجع الداخلي للطريق: {facility.road_id}</p>
      </TechnicalDetails>
    </div>
  )
}
