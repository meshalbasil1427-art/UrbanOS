import type { ReactNode } from 'react'

import {
  PROTOTYPE_DISCLAIMER_AR,
  unavailableLabel,
  uiiBandLabelAr,
  uriBandLabelAr,
} from '../../lib/displayLabels'
import { municipalRecommendation } from '../../lib/decisionLabels'
import {
  flagBadgeClass,
  uiiBandBadgeStyle,
  uriBandBadgeStyle,
} from '../../lib/mapStyles'
import type {
  MapSelection,
  ProjectDecisionInsight,
  ProjectResponse,
  RoadDecisionInsight,
  UIIResult,
  URIResult,
} from '../../types/api'

interface DecisionViewProps {
  selection: MapSelection | null
  uriByRoadId: Map<string, URIResult>
  uiiByProjectId: Map<string, UIIResult>
  projectsById: Map<string, ProjectResponse>
  decision: RoadDecisionInsight | ProjectDecisionInsight | null
  decisionLoading: boolean
  decisionError: string | null
  onBackToPriorities: () => void
  onShowMap: () => void
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="text-base font-semibold text-slate-300">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function ScoreBlock({
  label,
  score,
  bandAr,
  bandStyle,
}: {
  label: string
  score: number | string
  bandAr?: string
  bandStyle?: { backgroundColor: string }
}) {
  return (
    <div className="rounded-xl border border-slate-700/60 bg-slate-900/70 p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-4xl font-bold tabular-nums text-slate-50">{score}</p>
      {bandAr ? (
        <span
          className="mt-3 inline-block rounded-md px-3 py-1 text-sm font-semibold text-white"
          style={bandStyle}
        >
          {bandAr}
        </span>
      ) : null}
    </div>
  )
}

function DecisionFlags({
  decision,
  loading,
  error,
}: {
  decision: RoadDecisionInsight | ProjectDecisionInsight | null
  loading: boolean
  error: string | null
}) {
  if (loading) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-4">
        <div className="relative h-5 w-5 shrink-0">
          <div className="absolute inset-0 rounded-full border border-slate-700" />
          <div className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-sky-400" />
        </div>
        <p className="text-sm text-slate-400">جاري تحميل تنبيهات القرار...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-amber-900/50 bg-amber-950/25 px-4 py-3">
        <p className="text-sm font-medium text-amber-200">تعذر تحميل تنبيهات القرار</p>
        <p className="mt-1 text-xs text-amber-100/80">{error}</p>
      </div>
    )
  }

  if (!decision) return null

  const triggered = decision.flags.filter((f) => f.triggered)

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-violet-900/40 bg-violet-950/20 p-4">
        <p className="text-sm text-violet-300">إشارة القرار الرئيسية</p>
        <span
          className={`mt-2 inline-block rounded-md px-3 py-1.5 text-xs font-semibold ${flagBadgeClass(decision.primary_flag)}`}
        >
          {decision.primary_flag}
        </span>
        <p className="mt-3 text-sm text-slate-400">
          التوصية: {municipalRecommendation(decision.primary_flag)}
        </p>
      </div>
      {triggered.map((flag) => (
        <div
          key={flag.flag_type}
          className="rounded-xl border border-slate-800 bg-slate-900/55 p-4"
        >
          <span
            className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${flagBadgeClass(flag.flag_type)}`}
          >
            {flag.flag_type}
          </span>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">{flag.explanation}</p>
        </div>
      ))}
      {triggered.length === 0 ? (
        <p className="text-sm text-slate-500">لا توجد تنبيهات إضافية مفعّلة.</p>
      ) : null}
    </div>
  )
}

function InfoGrid({
  rows,
}: {
  rows: { label: string; value: string | number | null | undefined }[]
}) {
  return (
    <dl className="divide-y divide-slate-800/70 rounded-xl border border-slate-800 bg-slate-900/40">
      {rows
        .filter((r) => r.value !== null && r.value !== undefined && r.value !== '')
        .map((row) => (
          <div
            key={row.label}
            className="flex items-start justify-between gap-4 px-4 py-3"
          >
            <dt className="text-sm text-slate-500">{row.label}</dt>
            <dd className="text-left text-sm font-medium text-slate-200">{row.value}</dd>
          </div>
        ))}
    </dl>
  )
}

export function DecisionView({
  selection,
  uriByRoadId,
  uiiByProjectId,
  projectsById,
  decision,
  decisionLoading,
  decisionError,
  onBackToPriorities,
  onShowMap,
}: DecisionViewProps) {
  if (!selection || (selection.type !== 'road' && selection.type !== 'project')) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center md:px-6">
        <h1 className="text-2xl font-bold text-slate-50">تحليل القرار</h1>
        <p className="mt-4 text-base text-slate-400">
          اختر مشروعًا أو طريقًا من أولويات المراجعة أولًا
        </p>
        <button
          type="button"
          onClick={onBackToPriorities}
          className="mt-6 rounded-xl border border-slate-600 bg-slate-800/80 px-5 py-3 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
        >
          العودة إلى أولويات المراجعة
        </button>
      </div>
    )
  }

  if (selection.type === 'road') {
    const { road } = selection
    const uri = uriByRoadId.get(road.road_id)

    return (
      <div className="mx-auto max-w-3xl px-4 py-8 md:px-6">
        <h1 className="text-2xl font-bold text-slate-50">تحليل القرار — طريق</h1>
        <p className="mt-1 text-lg text-slate-300">{road.road_name ?? road.road_id}</p>

        <Section title="البيانات الأساسية">
          <InfoGrid
            rows={[
              { label: 'اسم الطريق', value: road.road_name },
              { label: 'الحي', value: road.district },
              { label: 'نوع الطريق', value: road.road_type },
              { label: 'معرّف الطريق', value: road.road_id },
            ]}
          />
        </Section>

        <Section title="مؤشر موثوقية الطريق URI">
          <ScoreBlock
            label="درجة المؤشر"
            score={uri ? uri.final_score : unavailableLabel()}
            bandAr={uri ? uriBandLabelAr(uri.band) : undefined}
            bandStyle={uri ? uriBandBadgeStyle(uri.band) : undefined}
          />
        </Section>

        <Section title="تنبيهات القرار">
          <DecisionFlags
            decision={decision}
            loading={decisionLoading}
            error={decisionError}
          />
        </Section>

        <Section title="لماذا هذا مهم؟">
          <p className="text-base leading-relaxed text-slate-400">
            يجمع هذا الطريق بين سياق الموثوقية والتعرض للمشاريع النشطة لدعم أولويات
            المراجعة البلدية.
          </p>
        </Section>

        <Section title="الإجراء البلدي المقترح للمراجعة">
          <p className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-base text-slate-300">
            {decision
              ? municipalRecommendation(decision.primary_flag)
              : 'يُحدَّد بعد تحميل إشارة القرار من النظام.'}
          </p>
        </Section>

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onShowMap}
            className="rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-500"
          >
            عرض على الخريطة
          </button>
          <button
            type="button"
            onClick={onBackToPriorities}
            className="rounded-xl border border-slate-700 px-5 py-3 text-sm text-slate-300 transition hover:border-slate-500"
          >
            العودة إلى الأولويات
          </button>
        </div>

        <p className="mt-6 text-xs text-slate-500">{PROTOTYPE_DISCLAIMER_AR}</p>
      </div>
    )
  }

  const { project } = selection
  const uii = uiiByProjectId.get(project.project_id)
  const operational = projectsById.get(project.project_id)

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:px-6">
      <h1 className="text-2xl font-bold text-slate-50">تحليل القرار — مشروع</h1>
      <p className="mt-1 text-lg text-slate-300">
        {project.project_type ?? project.project_id}
      </p>

      <Section title="البيانات الأساسية">
        <InfoGrid
          rows={[
            { label: 'رقم المشروع', value: project.project_id },
            { label: 'نوع المشروع', value: project.project_type },
            { label: 'الجهة', value: operational?.agency },
            { label: 'الحالة', value: project.status },
            { label: 'الأولوية', value: project.priority },
            { label: 'الطريق المرتبط', value: project.road_id },
          ]}
        />
      </Section>

      <Section title="مؤشر أثر المشروع UII">
        <ScoreBlock
          label="درجة المؤشر"
          score={uii ? uii.final_score : unavailableLabel()}
          bandAr={uii ? uiiBandLabelAr(uii.band) : undefined}
          bandStyle={uii ? uiiBandBadgeStyle(uii.band) : undefined}
        />
      </Section>

      <Section title="تنبيهات القرار">
        <DecisionFlags
          decision={decision}
          loading={decisionLoading}
          error={decisionError}
        />
      </Section>

      <Section title="عدسة العمل البلدي">
        <p className="text-base leading-relaxed text-slate-400">
          قد تتطلب المشاريع عالية الأثر تخطيطًا مروريًا، تواصلًا مع السكان، أو مراجعة
          تنسيقية بين الجهات.
        </p>
      </Section>

      <Section title="ما الذي يجب مراجعته؟">
        <p className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-base text-slate-300">
          {decision
            ? municipalRecommendation(decision.primary_flag)
            : 'يُحدَّد بعد تحميل إشارة القرار من النظام.'}
        </p>
      </Section>

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onShowMap}
          className="rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-500"
        >
          عرض على الخريطة
        </button>
        <button
          type="button"
          onClick={onBackToPriorities}
          className="rounded-xl border border-slate-700 px-5 py-3 text-sm text-slate-300 transition hover:border-slate-500"
        >
          العودة إلى الأولويات
        </button>
      </div>

      <p className="mt-6 text-xs text-slate-500">{PROTOTYPE_DISCLAIMER_AR}</p>
    </div>
  )
}
