import { useEffect, useRef, useState } from 'react'

import {
  MAP_BEFORE_YOU_DIG_CTA_AR,
  MAP_BEFORE_YOU_DIG_NEED_ROAD_AR,
  MAP_BEFORE_YOU_DIG_NEXT_AR,
  MAP_BEFORE_YOU_DIG_NEXT_HINT_AR,
  MAP_BEFORE_YOU_DIG_READ_ONLY_AR,
  districtLabelAr,
  facilityNameLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
  unavailableLabel,
} from '../../lib/displayLabels'
import { decisionFlagLabelAr } from '../../lib/decisionLabels'
import {
  AFFECTED_FACILITIES_TITLE_AR,
  BYD_DISABLED_STEP_HINT_AR,
  INDEX_UII_TECHNICAL_AR,
  INDEX_UOI_TECHNICAL_AR,
  INDEX_URI_TECHNICAL_AR,
  PROJECT_IMPACT_LABEL_AR,
  PROJECTS_ON_ROAD_TITLE_AR,
  ROAD_RELIABILITY_LABEL_AR,
  coordinationLevelAr,
  coordinationOpportunityTitleAr,
  projectImpactStatusAr,
  resolveProjectDisplayName,
  roadReliabilityStatusAr,
} from '../../lib/mapCopy'
import { TechnicalDetails } from '../ui/TechnicalDetails'
import { LiveTrafficEvidence } from '../traffic/LiveTrafficEvidence'
import type { TomTomEvidenceState } from '../../types/tomTom'
import type { ProjectImpactZone } from '../../types/mapDecision'
import { IMPACT_ZONE_DISCLOSURE_AR } from '../../lib/projectImpactZone'
import type {
  FacilityGeoResponse,
  ProjectGeoResponse,
  ProjectResponse,
  RoadDecisionInsight,
  RoadGeoResponse,
  UIIResult,
  UOIPairResult,
  URIResult,
} from '../../types/api'

const REVIEW_IMPACT_BANDS = new Set(['High', 'Severe', 'Critical'])

function findHighestProjectImpact(
  relatedProjects: ProjectGeoResponse[],
  uiiByProjectId: Map<string, UIIResult>,
): { project: ProjectGeoResponse; impact: UIIResult } | null {
  let highest: { project: ProjectGeoResponse; impact: UIIResult } | null = null
  for (const project of relatedProjects) {
    const impact = uiiByProjectId.get(project.project_id)
    if (!impact) continue
    if (!highest || impact.final_score > highest.impact.final_score) {
      highest = { project, impact }
    }
  }
  return highest
}

function readinessTone(score: number | null | undefined): string {
  if (score == null) return 'border-[var(--border-default)] bg-[var(--surface-secondary)]'
  if (score <= 49) return 'border-[var(--border-danger)] bg-[var(--surface-danger)]'
  if (score <= 59) return 'border-[var(--border-warning)] bg-[var(--surface-warning)]'
  return 'border-[#c9d9d3] bg-[var(--brand-soft)]'
}

interface BeforeYouDigPanelProps {
  open: boolean
  onClose: () => void
  selectedRoad: RoadGeoResponse | null
  uri: URIResult | null
  roadDecision: RoadDecisionInsight | null
  relatedProjects: ProjectGeoResponse[]
  relatedFacilities: FacilityGeoResponse[]
  strongOpportunities: UOIPairResult[]
  projectsById: Map<string, ProjectResponse>
  uiiByProjectId: Map<string, UIIResult>
  uoiLoading: boolean
  uoiAvailable: boolean
  liveEvidence: TomTomEvidenceState
  onRefreshLiveEvidence: () => void
  impactZone: ProjectImpactZone | null
  complaintCount: number | null
  complaintsAvailable: boolean
  publicCommunicationPriority: boolean
}

export function BeforeYouDigPanel({
  open,
  onClose,
  selectedRoad,
  uri,
  roadDecision,
  relatedProjects,
  relatedFacilities,
  strongOpportunities,
  projectsById,
  uiiByProjectId,
  uoiLoading,
  uoiAvailable,
  liveEvidence,
  onRefreshLiveEvidence,
  impactZone,
  complaintCount,
  complaintsAvailable,
  publicCommunicationPriority,
}: BeforeYouDigPanelProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  const [recommendationCopied, setRecommendationCopied] = useState(false)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    closeButtonRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (previouslyFocused?.isConnected) previouslyFocused.focus()
    }
  }, [open])

  if (!open) return null

  const projectLookup = new Map<string, { project_type?: string | null }>()
  for (const project of relatedProjects) {
    projectLookup.set(project.project_id, project)
  }
  for (const [id, project] of projectsById) {
    if (!projectLookup.has(id)) projectLookup.set(id, project)
  }

  const topOpportunity = strongOpportunities[0]
  const highestProjectImpact = findHighestProjectImpact(
    relatedProjects,
    uiiByProjectId,
  )
  const readinessScore = uri?.final_score
  const reviewFlags = (roadDecision?.flags ?? []).filter(
    (flag) => flag.triggered && flag.flag_type !== 'NormalMonitoringFlag',
  )
  const needsMunicipalReview =
    (readinessScore != null && readinessScore <= 59) ||
    (highestProjectImpact != null &&
      REVIEW_IMPACT_BANDS.has(highestProjectImpact.impact.band)) ||
    topOpportunity != null ||
    reviewFlags.length > 0
  const recommendedStep = needsMunicipalReview
    ? 'يوصى بمراجعة التوقيت وخطة إدارة الحركة'
    : 'يوصى باستكمال المراجعة البلدية المعتادة قبل التنفيذ'
  const decisionStatus = needsMunicipalReview
    ? 'تتطلب مراجعة بلدية قبل التنفيذ'
    : 'جاهزة للمراجعة البلدية المعتادة'
  const recommendationText = selectedRoad
    ? [
        'تقييم ما قبل التنفيذ — منصة راصد',
        `الطريق: ${roadNameLabelAr(selectedRoad.road_name)} (${selectedRoad.road_id})`,
        `القرار المقترح: ${decisionStatus}`,
        `الخطوة التالية: ${recommendedStep}`,
        `موثوقية الطريق: ${readinessScore ?? unavailableLabel()} من 100`,
        `أعلى أثر مشروع: ${highestProjectImpact?.impact.final_score ?? unavailableLabel()} من 100`,
        `فرصة التنسيق: ${topOpportunity?.final_score ?? unavailableLabel()} من 100`,
        'التقييم يدعم القرار ولا يستبدله. الاعتماد النهائي للجهة المختصة.',
      ].join('\n')
    : ''
  const municipalActions = [
    readinessScore != null && readinessScore <= 59
      ? {
          title: 'التحقق من موثوقية الطريق',
          reason: `درجة الجاهزية الحالية ${readinessScore} من 100.`,
          status: 'مطلوب',
        }
      : null,
    highestProjectImpact && REVIEW_IMPACT_BANDS.has(highestProjectImpact.impact.band)
      ? {
          title: 'مراجعة توقيت المشروع وخطة إدارة الحركة',
          reason: `أعلى مستوى أثر للمشروع ${highestProjectImpact.impact.final_score} من 100.`,
          status: 'للمراجعة',
        }
      : null,
    topOpportunity
      ? {
          title: 'تنسيق المشروعين قبل بدء الأعمال',
          reason: `فرصة التنسيق المسجلة ${topOpportunity.final_score} من 100.`,
          status: 'موصى به',
        }
      : null,
    reviewFlags.length > 0
      ? {
          title: 'فحص إشارات القرار مع الجهة المختصة',
          reason: `${reviewFlags.length} إشارات مستندة إلى الأدلة الحالية.`,
          status: 'للمراجعة',
        }
      : null,
    liveEvidence.traffic && (liveEvidence.traffic.roadClosure || liveEvidence.traffic.delaySeconds >= 60)
      ? {
          title: 'مراجعة خطة إدارة الحركة وفق الحالة الحية',
          reason: liveEvidence.traffic.roadClosure
            ? 'تظهر إشارة إغلاق حية على المقطع المروري الأقرب.'
            : `يظهر تأخير حي يقدّر بنحو ${Math.round(liveEvidence.traffic.delaySeconds / 60)} دقائق.`,
          status: 'تحقق مطلوب',
        }
      : null,
    liveEvidence.incidents.length > 0
      ? {
          title: 'التحقق من الحوادث والإغلاقات القريبة',
          reason: `${liveEvidence.incidents.length} واقعة حية ضمن النطاق القريب؛ لا ترتبط تلقائيًا بمشاريع راصد.`,
          status: 'دليل إضافي',
        }
      : null,
    liveEvidence.routes.length > 1
      ? {
          title: 'مقارنة بدائل الحركة قبل اعتماد الخطة',
          reason: `${liveEvidence.routes.length} مسارات مرورية متاحة للمراجعة البشرية.`,
          status: 'للمقارنة',
        }
      : null,
  ].filter((action): action is { title: string; reason: string; status: string } => action != null)

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-[rgba(30,41,37,0.45)] p-3 backdrop-blur-[2px] sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="before-you-dig-title"
        aria-describedby="before-you-dig-read-only"
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] shadow-[0_24px_70px_rgba(30,41,37,0.14)]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-[var(--border-default)] px-5 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold text-[var(--urban-cyan)]">
              {MAP_BEFORE_YOU_DIG_CTA_AR} · قراءة بلدية
            </p>
            <h2
              id="before-you-dig-title"
              className="mt-1 text-2xl font-bold tracking-tight text-[var(--urban-text)] sm:text-3xl"
            >
              تقييم ما قبل التنفيذ
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="إغلاق تقييم ما قبل التنفيذ"
            className="rounded-lg border border-[var(--border-default)] px-3 py-1.5 text-sm text-[var(--urban-text-muted)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--urban-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--urban-cyan)]"
          >
            إغلاق
          </button>
        </header>

        <div className="space-y-5 px-5 py-5 sm:px-6 sm:pb-6">
          <p
            id="before-you-dig-read-only"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)] px-4 py-3 text-sm leading-relaxed text-[var(--urban-text-muted)]"
          >
            <strong className="font-semibold text-[var(--urban-text)]">التقييم يدعم القرار ولا يستبدله.</strong>{' '}
            {MAP_BEFORE_YOU_DIG_READ_ONLY_AR}
          </p>

          {!selectedRoad ? (
            <div className="rounded-xl border border-[var(--border-warning)] bg-[var(--surface-warning)] px-4 py-3 text-sm leading-relaxed text-[var(--urban-text)]">
              {MAP_BEFORE_YOU_DIG_NEED_ROAD_AR}
            </div>
          ) : (
            <>
              <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-selected)] p-4 sm:p-5">
                <p className="text-xs font-semibold text-[var(--urban-cyan)]">القرار البلدي المقترح</p>
                <h3 className="mt-2 text-xl font-bold leading-snug text-[var(--urban-text)] sm:text-2xl">{decisionStatus}</h3>
                <p className="mt-2 text-sm font-semibold text-[var(--urban-text)]">{recommendedStep}</p>
                <p className="mt-1 text-sm leading-relaxed text-[var(--urban-text-muted)]">استنادًا إلى موثوقية الطريق وأثر المشاريع وفرص التنسيق المتاحة.</p>
                <div className="mt-4 flex flex-wrap gap-2 print:hidden">
                  <button type="button" className="urban-cta" onClick={() => void navigator.clipboard.writeText(recommendationText).then(() => setRecommendationCopied(true))}>{recommendationCopied ? 'تم نسخ التوصية' : 'نسخ التوصية'}</button>
                  <button type="button" className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-sm font-bold text-[var(--urban-text)] hover:border-[var(--brand-primary)] focus-visible:outline-2 focus-visible:outline-[var(--urban-cyan)]" onClick={() => window.print()}>طباعة أو حفظ PDF</button>
                </div>
                <p aria-live="polite" className="sr-only">{recommendationCopied ? 'تم نسخ التوصية' : ''}</p>
              </section>

              <section
                className={`overflow-hidden rounded-2xl border p-4 sm:p-5 ${readinessTone(readinessScore)}`}
              >
                <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                  <div>
                    <p className="text-xs font-semibold text-[var(--urban-cyan)]">
                      جاهزية الطريق للمراجعة
                    </p>
                    <h3 className="mt-2 text-xl font-bold leading-snug text-[var(--urban-text)] sm:text-2xl">
                      {roadNameLabelAr(selectedRoad.road_name)}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--urban-text-muted)]">
                      {districtLabelAr(selectedRoad.district)} · {selectedRoad.road_id}
                    </p>
                  </div>
                  <div className="sm:min-w-40 sm:text-left">
                    <p className="text-xs font-semibold text-[var(--urban-text-muted)]">
                      {ROAD_RELIABILITY_LABEL_AR}
                    </p>
                    {readinessScore == null ? (
                      <p className="mt-2 text-xl font-bold text-[var(--urban-text)]">
                        {unavailableLabel()}
                      </p>
                    ) : (
                      <p className="mt-1 tabular-nums text-[var(--urban-text)]" dir="ltr">
                        <span className="text-4xl font-bold tracking-tight">
                          {readinessScore}
                        </span>
                        <span className="mr-1 text-sm text-[var(--urban-text-muted)]">
                          /100
                        </span>
                      </p>
                    )}
                    <p className="mt-1 text-sm font-semibold text-[var(--urban-text)]">
                      {roadReliabilityStatusAr(readinessScore)}
                    </p>
                  </div>
                </div>
              </section>

              <div className="grid gap-3 sm:grid-cols-2">
                <section className="rounded-xl border border-[color-mix(in srgb, var(--status-relation) 40%, transparent)] bg-[color-mix(in srgb, var(--status-relation) 12%, var(--surface-primary))] p-4">
                  <p className="text-xs font-semibold text-[var(--urban-text-muted)]">
                    {PROJECT_IMPACT_LABEL_AR}
                  </p>
                  {highestProjectImpact ? (
                    <>
                      <p className="mt-2 tabular-nums text-[var(--urban-text)]" dir="ltr">
                        <span className="text-3xl font-bold">
                          {highestProjectImpact.impact.final_score}
                        </span>
                        <span className="mr-1 text-xs text-[var(--urban-text-muted)]">
                          /100
                        </span>
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[var(--urban-text)]">
                        {projectImpactStatusAr(highestProjectImpact.impact.band)}
                      </p>
                      <p className="mt-2 text-xs text-[var(--urban-text-muted)]">
                        أعلى أثر قائم: {' '}
                        {projectTypeLabelAr(
                          highestProjectImpact.project.project_type,
                        )}
                      </p>
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-[var(--urban-text-muted)]">
                      {unavailableLabel()}
                    </p>
                  )}
                </section>

                <section className="rounded-xl border border-[var(--border-default)] bg-[var(--brand-soft)] p-4">
                  <p className="text-xs font-semibold text-[var(--urban-text-muted)]">
                    فرصة التنسيق
                  </p>
                  {uoiLoading ? (
                    <p className="mt-3 text-sm text-[var(--urban-text-muted)]">
                      جارٍ تحميل معلومات التنسيق…
                    </p>
                  ) : uoiAvailable && topOpportunity ? (
                    <>
                      <p className="mt-2 tabular-nums text-[var(--urban-cyan)]" dir="ltr">
                        <span className="text-3xl font-bold">
                          {topOpportunity.final_score}
                        </span>
                        <span className="mr-1 text-xs text-[var(--urban-text-muted)]">
                          /100
                        </span>
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[var(--urban-text)]">
                        {coordinationLevelAr(topOpportunity.band)}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--urban-text-muted)]">
                        {coordinationOpportunityTitleAr(
                          resolveProjectDisplayName(
                            topOpportunity.project_id_a,
                            projectLookup,
                          ),
                          resolveProjectDisplayName(
                            topOpportunity.project_id_b,
                            projectLookup,
                          ),
                        )}
                      </p>
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-[var(--urban-text-muted)]">
                      لا توجد فرصة تنسيق مرتفعة متاحة حاليًا.
                    </p>
                  )}
                </section>
              </div>

              <details className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-4">
                <summary className="cursor-pointer text-sm font-bold text-[var(--urban-text)] focus-visible:outline-2 focus-visible:outline-[var(--urban-cyan)]">عرض الأدلة التفصيلية ومنهجية التوصية</summary>
                <div className="mt-4 space-y-4">
              {impactZone ? (
                <section className="rounded-xl border border-[var(--border-warning)] bg-[var(--surface-warning)] p-4">
                  <h3 className="text-sm font-bold text-[var(--urban-text)]">نطاق التأثر المحتمل</h3>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    <div><p className="text-xs text-[var(--urban-text-muted)]">تأثير مباشر</p><strong>{impactZone.directRadiusMeters} مترًا</strong></div>
                    <div><p className="text-xs text-[var(--urban-text-muted)]">تأثير مرتفع</p><strong>{impactZone.highRadiusMeters} مترًا</strong></div>
                    <div><p className="text-xs text-[var(--urban-text-muted)]">تأثير ممتد</p><strong>{impactZone.extendedRadiusMeters} مترًا</strong></div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[var(--urban-text-muted)]">يشمل {impactZone.affectedDistrictIds.length} من الأحياء و{impactZone.affectedFacilityIds.length} من المرافق الحساسة و{impactZone.relatedProjectIds.length} من المشاريع المرتبطة.</p>
                  <p className="mt-2 text-[11px] leading-relaxed text-[var(--urban-text-muted)]">{IMPACT_ZONE_DISCLOSURE_AR}</p>
                </section>
              ) : null}

              <section className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-4">
                <h3 className="text-sm font-bold text-[var(--urban-text)]">إجراءات المراجعة البلدية</h3>
                {municipalActions.length > 0 ? (
                  <ul className="mt-3 space-y-2">
                    {municipalActions.map((action) => (
                      <li key={action.title} className="grid gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-3 py-2.5 sm:grid-cols-[1fr_auto]">
                        <div><p className="text-sm font-semibold text-[var(--urban-text)]">{action.title}</p><p className="mt-1 text-xs text-[var(--urban-text-muted)]">{action.reason}</p></div>
                        <span className="self-start rounded-md bg-[var(--brand-soft)] px-2 py-1 text-xs font-bold text-[var(--urban-cyan)]">{action.status}</span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-2 text-sm text-[var(--urban-text-muted)]">استكمال المراجعة البلدية المعتادة وفق الإجراءات المعتمدة.</p>}
              </section>

              <LiveTrafficEvidence evidence={liveEvidence} onRefresh={onRefreshLiveEvidence} />

              <details className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-4">
                <summary className="cursor-pointer text-sm font-bold text-[var(--urban-text)] focus-visible:outline-2 focus-visible:outline-[var(--urban-cyan)]">لماذا ظهرت هذه التوصية؟</summary>
                <div className="mt-3 space-y-2 text-sm text-[var(--urban-text-muted)]">
                  {readinessScore != null ? (
                    <p>
                      موثوقية الطريق {readinessScore} من 100 —{' '}
                      {readinessScore <= 59
                        ? 'دون عتبة الاعتماد المطمئن، ولذلك تتطلب مراجعة بلدية لحالة الطريق قبل اعتماد أعمال جديدة عليه.'
                        : 'ضمن نطاق مستقر نسبيًا، مع استمرار المتابعة البلدية المعتادة.'}{' '}
                      <span className="urban-chip">نموذج راصد</span>
                    </p>
                  ) : null}
                  {highestProjectImpact ? (
                    <p>
                      أعلى أثر مشروع {highestProjectImpact.impact.final_score} من 100 (
                      {projectImpactStatusAr(highestProjectImpact.impact.band)}) — كلما ارتفع الأثر، زادت الحاجة لمراجعة توقيت التنفيذ وخطة إدارة الحركة قبل بدء الأعمال.{' '}
                      <span className="urban-chip">نموذج راصد</span>
                    </p>
                  ) : null}
                  {relatedProjects.length > 0 ? (
                    <p>
                      {relatedProjects.length} مشاريع قائمة على الطريق نفسه — تزايد عدد الأعمال المتزامنة يرفع ضغط التنفيذ ويستدعي تنسيق الجدولة بينها.{' '}
                      <span className="urban-chip">بيانات نموذجية</span>
                    </p>
                  ) : null}
                  {topOpportunity ? (
                    <p>
                      فرصة تنسيق {topOpportunity.final_score} من 100 ({coordinationLevelAr(topOpportunity.band)}) — مشروع آخر على المحور نفسه ضمن فترة متقاربة، ولذلك يوصى بمراجعة مشتركة للجدولين قبل الاعتماد.{' '}
                      <span className="urban-chip">نموذج راصد</span>
                    </p>
                  ) : null}
                  {liveEvidence.traffic ? (
                    <p>
                      دليل حركة حي من TomTom يوضح السياق المروري الحالي دون أن يغيّر درجة موثوقية الطريق الأساسية.{' '}
                      <span className="urban-chip">بيانات TomTom الحية</span>
                    </p>
                  ) : null}
                  <p className="font-semibold text-[var(--urban-text)]">النتيجة: مراجعة بشرية من الجهة المختصة قبل التنفيذ.</p>
                </div>
              </details>

              <details className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-4">
                <summary className="cursor-pointer text-sm font-bold text-[var(--urban-text)] focus-visible:outline-2 focus-visible:outline-[var(--urban-cyan)]">المؤشرات المرتبطة بالتحدي</summary>
                <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                  <div><dt className="text-[var(--urban-text-muted)]">المشاريع المتزامنة على المحور</dt><dd>{relatedProjects.length} · متاح ضمن بيانات النموذج</dd></div>
                  <div><dt className="text-[var(--urban-text-muted)]">زمن الرحلة الحالي</dt><dd>{liveEvidence.traffic ? `${Math.round(liveEvidence.traffic.currentTravelTimeSeconds / 60)} دقيقة · متاح من TomTom` : 'غير متوفر لهذه الحالة'}</dd></div>
                  <div><dt className="text-[var(--urban-text-muted)]">نسبة التأخير الحالية</dt><dd>{liveEvidence.traffic ? `${liveEvidence.traffic.delayPercent}% · متاح من TomTom` : 'غير متوفر لهذه الحالة'}</dd></div>
                  <div><dt className="text-[var(--urban-text-muted)]">عدد البلاغات والشكاوى النموذجية المرتبطة</dt><dd>{complaintsAvailable && complaintCount != null ? `${complaintCount} · متاح ضمن بيانات النموذج` : 'غير متوفر لهذه الحالة'}</dd></div>
                  <div><dt className="text-[var(--urban-text-muted)]">متوسط زمن الرحلة التاريخي</dt><dd>غير متصل بمصدر بيانات تاريخي حاليًا</dd></div>
                  <div><dt className="text-[var(--urban-text-muted)]">التواصل المجتمعي</dt><dd>{publicCommunicationPriority ? 'يوصى بإشعار السكان · متاح ضمن بيانات النموذج' : 'لا تظهر أولوية مرتفعة لهذه الحالة'}</dd></div>
                </dl>
              </details>

              <p className="rounded-xl border border-[var(--border-default)] bg-[var(--brand-soft)] px-4 py-3 text-xs leading-relaxed text-[var(--urban-text-muted)]">
                يعتمد تقييم راصد الأساسي على بيانات نموذجية، وتُعرض بيانات TomTom الحية بوصفها دليلًا مروريًا إضافيًا. القرار النهائي للجهة المختصة.
              </p>

              <section className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-4">
                <h3 className="text-sm font-bold text-[var(--urban-text)]">سلسلة الأدلة والقرار</h3>
                <ol className="mt-3 grid gap-2 text-xs leading-relaxed text-[var(--urban-text-muted)] sm:grid-cols-2">
                  <li className="rounded-lg bg-[var(--surface-primary)] px-3 py-2"><strong className="text-[var(--urban-text)]">١ · قراءة راصد الأساسية</strong><br />موثوقية الطريق وأثر المشاريع وفرص التنسيق من بيانات النموذج.</li>
                  <li className="rounded-lg bg-[var(--surface-primary)] px-3 py-2"><strong className="text-[var(--urban-text)]">٢ · الدليل المروري الحي</strong><br />سرعة وتأخير وحوادث ومسارات من TomTom عند توفر الخدمة.</li>
                  <li className="rounded-lg bg-[var(--surface-primary)] px-3 py-2 sm:col-span-2"><strong className="text-[var(--urban-text)]">٣ · مراجعة بشرية واعتماد بلدي</strong><br />تتحقق الجهة المختصة من التوقيت وخطة الحركة ثم تتخذ القرار النهائي.</li>
                </ol>
              </section>

              <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[var(--urban-text)]">
                    الأدلة الداعمة للتقييم
                  </h3>
                  <div className="flex flex-wrap gap-2 text-xs text-[var(--urban-text-muted)]">
                    <span>{relatedProjects.length} مشاريع</span>
                    <span>·</span>
                    <span>{relatedFacilities.length} مرافق</span>
                  </div>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold text-[var(--urban-text-muted)]">
                      {PROJECTS_ON_ROAD_TITLE_AR}
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {relatedProjects.length === 0 ? (
                        <li className="text-sm text-[var(--urban-text-muted)]">
                          لا توجد مشاريع قائمة على هذا الطريق.
                        </li>
                      ) : (
                        relatedProjects.map((project) => (
                          <li
                            key={project.project_id}
                            className="rounded-lg bg-[var(--surface-primary)] px-3 py-2 text-sm text-[var(--urban-text)]"
                          >
                            {projectTypeLabelAr(project.project_type)}
                          </li>
                        ))
                      )}
                    </ul>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[var(--urban-text-muted)]">
                      {AFFECTED_FACILITIES_TITLE_AR}
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {relatedFacilities.length === 0 ? (
                        <li className="text-sm text-[var(--urban-text-muted)]">
                          لا توجد مرافق متأثرة في النطاق الحالي.
                        </li>
                      ) : (
                        relatedFacilities.map((facility) => (
                          <li
                            key={facility.facility_id}
                            className="rounded-lg bg-[var(--surface-primary)] px-3 py-2 text-sm text-[var(--urban-text)]"
                          >
                            {facilityNameLabelAr(facility.facility_type)}
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-[var(--border-warning)] bg-[var(--surface-warning)] p-4">
                <h3 className="text-sm font-bold text-[var(--urban-text)]">
                  إشارات للمراجعة البلدية
                </h3>
                {reviewFlags.length > 0 ? (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {reviewFlags.map((flag) => (
                      <li
                        key={flag.flag_type}
                        className="rounded-md border border-[var(--border-warning)] bg-[var(--surface-warning)] px-2.5 py-1.5 text-xs font-semibold text-[#a76812]"
                      >
                        {decisionFlagLabelAr(flag.flag_type)}
                      </li>
                    ))}
                  </ul>
                ) : roadDecision ? (
                  <p className="mt-2 text-sm text-[var(--urban-text-muted)]">
                    لا توجد إشارات قرار إضافية ضمن البيانات المتاحة.
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-[var(--urban-text-muted)]">
                    إشارات القرار غير متوفرة حاليًا؛ بقيت الأدلة الأساسية ظاهرة.
                  </p>
                )}
              </section>

              <TechnicalDetails>
                <p>المرجع الداخلي للطريق: {selectedRoad.road_id}</p>
                {relatedProjects.map((project) => (
                  <p key={project.project_id}>
                    المرجع الداخلي للمشروع (
                    {projectTypeLabelAr(project.project_type)}): {project.project_id}
                  </p>
                ))}
                <p>{INDEX_URI_TECHNICAL_AR}</p>
                <p>{INDEX_UII_TECHNICAL_AR}</p>
                <p>{INDEX_UOI_TECHNICAL_AR}</p>
              </TechnicalDetails>
                </div>
              </details>
            </>
          )}

          <div className="border-t border-[var(--border-default)] pt-4">
            <button
              type="button"
              disabled
              title={BYD_DISABLED_STEP_HINT_AR}
              className="urban-cta disabled:cursor-not-allowed disabled:opacity-55"
            >
              {MAP_BEFORE_YOU_DIG_NEXT_AR}
            </button>
            <p className="mt-2 text-center text-[11px] text-[var(--urban-text-muted)]">
              {MAP_BEFORE_YOU_DIG_NEXT_HINT_AR}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
