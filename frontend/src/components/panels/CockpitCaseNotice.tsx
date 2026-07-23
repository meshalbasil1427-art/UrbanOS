import { useEffect } from 'react'

import type { CockpitCase } from '../../types/cockpitCase'
import type { FacilityGeoResponse, ProjectResponse, RoadGeoResponse, UOIPairResult } from '../../types/api'
import {
  facilityNameLabelAr,
  formatProjectScheduleAr,
  projectTypeLabelAr,
  roadNameLabelAr,
} from '../../lib/displayLabels'

interface CockpitCaseNoticeProps {
  cockpitCase: CockpitCase
  onClose: () => void
  coordinationPair?: UOIPairResult | null
  projectsById?: Map<string, ProjectResponse>
  roadLookup?: Map<string, RoadGeoResponse>
  relatedFacilities?: FacilityGeoResponse[]
  onBeforeYouDig?: () => void
}

const EMPTY_PROJECTS_BY_ID = new Map<string, ProjectResponse>()
const EMPTY_ROADS_BY_ID = new Map<string, RoadGeoResponse>()
const EMPTY_RELATED_FACILITIES: FacilityGeoResponse[] = []

export function CockpitCaseNotice({
  cockpitCase,
  onClose,
  coordinationPair,
  projectsById = EMPTY_PROJECTS_BY_ID,
  roadLookup = EMPTY_ROADS_BY_ID,
  relatedFacilities = EMPTY_RELATED_FACILITIES,
  onBeforeYouDig,
}: CockpitCaseNoticeProps) {
  const visible =
    cockpitCase.status === 'loading' ||
    cockpitCase.status === 'unavailable' ||
    cockpitCase.status === 'error' ||
    ((cockpitCase.status === 'ready' || cockpitCase.status === 'partial') &&
      cockpitCase.value.kind === 'coordination')

  useEffect(() => {
    if (!visible) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, visible])

  if (
    cockpitCase.status === 'neutral' ||
    ((cockpitCase.status === 'ready' || cockpitCase.status === 'partial') &&
      cockpitCase.value.kind !== 'coordination')
  ) {
    return null
  }

  let eyebrow = 'حالة الرابط'
  let title = 'جاري استعادة الحالة المطلوبة'
  let detail = 'يتم حل الرابط مقابل البيانات المتاحة حاليًا.'
  let score: number | undefined
  let projectIds: readonly [string, string] | null = null

  if (cockpitCase.status === 'unavailable') {
    title = 'الحالة المطلوبة غير متاحة'
    detail = cockpitCase.reason
  } else if (cockpitCase.status === 'error') {
    title = 'تعذر استعادة الحالة المطلوبة'
    detail = cockpitCase.message
  } else if (
    cockpitCase.status === 'ready' ||
    cockpitCase.status === 'partial'
  ) {
    if (cockpitCase.value.kind !== 'coordination') return null
    eyebrow = 'فرصة تنسيق'
    title = cockpitCase.value.projectLabelsAr.join(' + ')
    const uoi = cockpitCase.value.evidence.uoi
    score = uoi?.score
    projectIds = cockpitCase.value.projectIds
    detail =
      uoi?.availability === 'loading'
        ? 'جاري تحميل دليل فرصة التنسيق.'
        : uoi?.availability === 'available'
          ? 'عرض انتقالي للقراءة فقط. لا يدمج المشاريع ولا يغيّر جدولها.'
          : 'المشروعان متاحان، لكن دليل فرصة التنسيق غير متوفر حاليًا.'
  }

  const projectA = projectIds ? projectsById.get(projectIds[0]) : undefined
  const projectB = projectIds ? projectsById.get(projectIds[1]) : undefined
  const roadA = projectA ? roadLookup.get(projectA.road_id) : undefined
  const roadB = projectB ? roadLookup.get(projectB.road_id) : undefined
  const sharedRoad = roadA && roadB && roadA.road_id === roadB.road_id ? roadA : undefined
  const scheduleA = formatProjectScheduleAr(projectA?.planned_start, projectA?.planned_end)
  const scheduleB = formatProjectScheduleAr(projectB?.planned_start, projectB?.planned_end)

  return (
    <aside className="decision-drawer" aria-label="تفاصيل حالة الرابط">
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border-default)] px-4 py-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[var(--urban-cyan)]">
            {eyebrow}
          </p>
          <h2 className="mt-1 text-lg font-bold text-[var(--urban-text)]">
            {title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق تفاصيل حالة الرابط"
          className="rounded-lg border border-[var(--border-default)] px-2 py-1 text-sm text-[var(--urban-text-muted)]"
        >
          إغلاق
        </button>
      </div>
      <div className="decision-drawer__body space-y-3">
        {score !== undefined ? (
          <p className="text-sm text-[var(--urban-text)]">
            مؤشر فرصة التنسيق: <span className="tabular-nums">{score}</span> من
            100
          </p>
        ) : null}
        <p className="text-sm leading-relaxed text-[var(--urban-text-muted)]">
          {detail}
        </p>
        {projectIds ? <>
          <section className="rounded-xl border border-[var(--brand-primary)] bg-[var(--brand-soft)] p-3">
            <p className="text-xs font-semibold text-[var(--urban-cyan)]">فرصة تنسيق قوية</p>
            <p className="mt-2 text-sm font-bold">المشروعان مرتبطان {sharedRoad ? 'بالمحور نفسه' : 'بمحورين متصلين'} خلال فترة زمنية متقاربة.</p>
            <p className="mt-2 text-xs leading-relaxed text-[var(--urban-text-muted)]">يوصى بمراجعة توقيت المشروعين وفرصة تنفيذ الأعمال ضمن نافذة منسقة. لا يدمج راصد المشاريع ولا يعيد جدولتها.</p>
          </section>
          <dl className="grid gap-2 text-sm">
            <div className="rounded-lg border border-[var(--border-default)] p-2.5"><dt className="font-semibold">{projectTypeLabelAr(projectA?.project_type)} <span className="urban-chip" translate="no">{projectIds[0]}</span></dt><dd className="mt-1 text-xs text-[var(--urban-text-muted)]">{scheduleA.startLabel} · {scheduleA.endLabel}</dd></div>
            <div className="rounded-lg border border-[var(--border-default)] p-2.5"><dt className="font-semibold">{projectTypeLabelAr(projectB?.project_type)} <span className="urban-chip" translate="no">{projectIds[1]}</span></dt><dd className="mt-1 text-xs text-[var(--urban-text-muted)]">{scheduleB.startLabel} · {scheduleB.endLabel}</dd></div>
          </dl>
          <section>
            <h3 className="text-sm font-bold">أدلة العلاقة</h3>
            <ul className="mt-2 space-y-1.5 text-xs text-[var(--urban-text-muted)]">
              {sharedRoad ? <li>الطريق نفسه: {roadNameLabelAr(sharedRoad.road_name)}</li> : <li>طريقان متصلان ضمن نطاق النموذج.</li>}
              {coordinationPair?.breakdown.temporal_proximity_score != null ? <li>تقارب زمني مدعوم بمحرك UOI.</li> : null}
              {coordinationPair?.breakdown.spatial_proximity_score != null ? <li>تقارب مكاني مدعوم بمحرك UOI.</li> : null}
              {(coordinationPair?.breakdown.shared_facility_exposure_score ?? 0) > 0 ? <li>تعرض مشترك لمرافق حساسة.</li> : null}
              {relatedFacilities.length > 0 ? <li>مرافق مرتبطة: {relatedFacilities.map((facility) => facilityNameLabelAr(facility.facility_name)).join('، ')}</li> : null}
            </ul>
          </section>
          {coordinationPair ? <details className="rounded-lg border border-[var(--border-default)] p-3"><summary className="cursor-pointer text-sm font-bold">تفصيل دليل UOI</summary><dl className="mt-2 grid gap-1.5 text-xs text-[var(--urban-text-muted)]"><div className="flex justify-between gap-3"><dt>التقارب المكاني</dt><dd className="tabular-nums">{coordinationPair.breakdown.spatial_proximity_score}</dd></div><div className="flex justify-between gap-3"><dt>التقارب الزمني</dt><dd className="tabular-nums">{coordinationPair.breakdown.temporal_proximity_score}</dd></div><div className="flex justify-between gap-3"><dt>الحي المشترك</dt><dd className="tabular-nums">{coordinationPair.breakdown.shared_district_score}</dd></div><div className="flex justify-between gap-3"><dt>الاضطراب المجمع</dt><dd className="tabular-nums">{coordinationPair.breakdown.combined_disruption_score}</dd></div><div className="flex justify-between gap-3"><dt>تداخل هشاشة الطريق</dt><dd className="tabular-nums">{coordinationPair.breakdown.fragility_overlap_score}</dd></div><div className="flex justify-between gap-3"><dt>المرافق المشتركة</dt><dd className="tabular-nums">{coordinationPair.breakdown.shared_facility_exposure_score}</dd></div><div className="flex justify-between gap-3"><dt>توافق نوعي المشروعين</dt><dd className="tabular-nums">{coordinationPair.breakdown.project_type_compatibility_score}</dd></div></dl></details> : null}
          {onBeforeYouDig ? <button type="button" onClick={onBeforeYouDig} className="urban-cta w-full">فتح تقييم ما قبل التنفيذ</button> : null}
        </> : null}
      </div>
    </aside>
  )
}
