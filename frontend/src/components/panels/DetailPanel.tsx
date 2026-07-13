import type { ReactNode } from 'react'

import {
  PROTOTYPE_DISCLAIMER_AR,
  agencyLabelAr,
  districtLabelAr,
  facilityTypeLabelAr,
  formatProjectDateRange,
  projectPriorityLabelAr,
  projectStatusLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
  roadTypeLabelAr,
  unavailableLabel,
  uiiBandLabelAr,
  uriBandLabelAr,
} from '../../lib/displayLabels'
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

interface DetailPanelProps {
  selection: MapSelection | null
  uriByRoadId: Map<string, URIResult>
  uiiByProjectId: Map<string, UIIResult>
  projectsById: Map<string, ProjectResponse>
  decision: RoadDecisionInsight | ProjectDecisionInsight | null
  decisionLoading: boolean
  decisionError: string | null
  onClose: () => void
}

function PanelShell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
}) {
  return (
    <aside className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-slate-800/90 bg-gradient-to-b from-[#0c1526] to-[#070d18] shadow-xl">
      <div className="border-b border-slate-800/80 px-4 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 text-right">
            <h2 className="text-lg font-bold leading-snug text-slate-50">{title}</h2>
            {subtitle ? (
              <p className="mt-1 font-mono text-xs text-slate-500">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-slate-700/80 bg-slate-900/60 px-3 py-1.5 text-sm text-slate-400 transition hover:border-slate-500 hover:text-slate-200"
          >
            مسح
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
      <footer className="border-t border-slate-800/80 px-4 py-3">
        <p className="text-xs leading-relaxed text-slate-500">{PROTOTYPE_DISCLAIMER_AR}</p>
      </footer>
    </aside>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-4">
      <p className="text-sm font-semibold text-slate-400">{title}</p>
      <div className="mt-2">{children}</div>
    </section>
  )
}

function ScoreCard({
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
    <div className="rounded-xl border border-slate-700/60 bg-slate-900/70 p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-4xl font-bold tabular-nums text-slate-50">{score}</p>
      {bandAr ? (
        <span
          className="mt-2 inline-block rounded-md px-3 py-1 text-sm font-semibold text-white"
          style={bandStyle}
        >
          {bandAr}
        </span>
      ) : null}
    </div>
  )
}

function MetaBadge({ label }: { label: string }) {
  return (
    <span className="rounded-md border border-slate-700/80 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-300">
      {label}
    </span>
  )
}

function PanelLoading() {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3">
      <div className="relative h-5 w-5 shrink-0">
        <div className="absolute inset-0 rounded-full border border-slate-700" />
        <div className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-sky-400" />
      </div>
      <p className="text-sm text-slate-400">جاري تحميل تنبيهات القرار...</p>
    </div>
  )
}

function DecisionBlock({
  decision,
  loading,
  error,
}: {
  decision: RoadDecisionInsight | ProjectDecisionInsight | null
  loading: boolean
  error: string | null
}) {
  if (loading) return <PanelLoading />

  if (error) {
    return (
      <div className="rounded-xl border border-amber-900/50 bg-amber-950/25 px-4 py-3">
        <p className="text-sm font-medium text-amber-200">تعذر تحميل تنبيهات القرار</p>
        <p className="mt-1 text-xs leading-relaxed text-amber-100/80">{error}</p>
        <p className="mt-2 text-xs text-slate-500">تفاصيل العنصر أعلاه ما زالت متاحة.</p>
      </div>
    )
  }

  if (!decision) return null

  const triggeredFlags = decision.flags.filter((flag) => flag.triggered)

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-violet-900/40 bg-violet-950/20 p-4">
        <p className="text-sm text-violet-300/90">إشارة القرار الرئيسية</p>
        <span
          className={`mt-2 inline-block rounded-md px-3 py-1.5 text-xs font-semibold ${flagBadgeClass(decision.primary_flag)}`}
        >
          {decision.primary_flag}
        </span>
      </div>
      {triggeredFlags.length > 0 ? (
        triggeredFlags.map((flag) => (
          <div
            key={flag.flag_type}
            className="rounded-xl border border-slate-800 bg-slate-900/55 p-3.5"
          >
            <span
              className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${flagBadgeClass(flag.flag_type)}`}
            >
              {flag.flag_type}
            </span>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{flag.explanation}</p>
          </div>
        ))
      ) : (
        <p className="text-sm text-slate-500">لا توجد تنبيهات إضافية مفعّلة لهذا العنصر.</p>
      )}
    </div>
  )
}

function InfoRow({
  label,
  value,
}: {
  label: string
  value: string | number | null | undefined
}) {
  if (value === null || value === undefined || value === '') return null
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-800/70 py-2.5 last:border-0">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="text-left text-sm font-medium text-slate-200">{value}</dd>
    </div>
  )
}

function EmptyPanel() {
  return (
    <aside className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-slate-800/90 bg-gradient-to-b from-[#0c1526] to-[#070d18] shadow-xl">
      <div className="border-b border-slate-800/80 px-4 py-4">
        <h2 className="text-lg font-bold text-slate-50">تفاصيل القرار</h2>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <p className="text-base leading-relaxed text-slate-300">
          اختر مشروعًا أو طريقًا من قائمة الأولويات أو من الخريطة
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          تعرض منصة راصد مؤشرات تفسيرية تساعد البلدية على تحديد الطرق والمشاريع التي تحتاج
          مراجعة، تنسيق، أو تواصل مع السكان.
        </p>

        <div className="mt-5 rounded-xl border border-sky-900/40 bg-sky-950/20 p-4">
          <p className="text-sm font-semibold text-sky-300">مسار العرض التوضيحي</p>
          <ol className="mt-3 space-y-2 text-sm text-slate-300">
            <li>1. ابدأ من قائمة المشاريع عالية الأثر.</li>
            <li>2. اختر مشروعًا.</li>
            <li>3. راجع مؤشر الأثر UII.</li>
            <li>4. راجع تنبيهات القرار.</li>
            <li>5. افتح طبقة المرافق لمعرفة التعرض العام.</li>
          </ol>
        </div>
      </div>
      <footer className="border-t border-slate-800/80 px-4 py-3">
        <p className="text-xs leading-relaxed text-slate-500">{PROTOTYPE_DISCLAIMER_AR}</p>
      </footer>
    </aside>
  )
}

export function DetailPanel({
  selection,
  uriByRoadId,
  uiiByProjectId,
  projectsById,
  decision,
  decisionLoading,
  decisionError,
  onClose,
}: DetailPanelProps) {
  if (!selection) {
    return <EmptyPanel />
  }

  if (selection.type === 'road') {
    const { road } = selection
    const uri = uriByRoadId.get(road.road_id)

    return (
      <PanelShell
        title={road.road_name ?? road.road_id}
        subtitle={road.road_id}
        onClose={onClose}
      >
        <div className="flex flex-wrap justify-end gap-2">
          {road.district ? (
            <MetaBadge label={`الحي: ${districtLabelAr(road.district)}`} />
          ) : null}
          {road.road_type ? (
            <MetaBadge label={`نوع الطريق: ${roadTypeLabelAr(road.road_type)}`} />
          ) : null}
        </div>

        <Section title="مؤشر موثوقية الطريق URI">
          <ScoreCard
            label="درجة المؤشر"
            score={uri ? uri.final_score : unavailableLabel()}
            bandAr={uri ? uriBandLabelAr(uri.band) : undefined}
            bandStyle={uri ? uriBandBadgeStyle(uri.band) : undefined}
          />
        </Section>

        <Section title="تنبيهات القرار">
          <DecisionBlock
            decision={decision}
            loading={decisionLoading}
            error={decisionError}
          />
        </Section>

        <Section title="لماذا يهم هذا؟">
          <p className="text-sm leading-relaxed text-slate-400">
            يجمع هذا الطريق بين سياق الموثوقية والتعرض للمشاريع النشطة لدعم أولويات
            المراجعة البلدية.
          </p>
        </Section>

        <Section title="تفاصيل الطريق">
          <dl>
            <InfoRow label="اسم الطريق" value={roadNameLabelAr(road.road_name)} />
            <InfoRow label="معرّف الطريق" value={road.road_id} />
            <InfoRow label="الحي" value={districtLabelAr(road.district)} />
            <InfoRow label="نوع الطريق" value={roadTypeLabelAr(road.road_type)} />
            <InfoRow
              label="تصنيف URI"
              value={uri ? uriBandLabelAr(uri.band) : unavailableLabel()}
            />
          </dl>
        </Section>
      </PanelShell>
    )
  }

  if (selection.type === 'project') {
    const { project } = selection
    const uii = uiiByProjectId.get(project.project_id)
    const operational = projectsById.get(project.project_id)

    return (
      <PanelShell
        title={projectTypeLabelAr(project.project_type)}
        subtitle={project.project_id}
        onClose={onClose}
      >
        <div className="flex flex-wrap justify-end gap-2">
          {project.status ? (
            <MetaBadge label={`الحالة: ${projectStatusLabelAr(project.status)}`} />
          ) : null}
          {project.priority ? (
            <MetaBadge label={`الأولوية: ${projectPriorityLabelAr(project.priority)}`} />
          ) : null}
          {operational?.agency ? (
            <MetaBadge
              label={`الجهة: ${agencyLabelAr(operational.agency, project.project_type ?? operational.project_type)}`}
            />
          ) : null}
        </div>

        <Section title="مؤشر أثر المشروع UII">
          <ScoreCard
            label="درجة المؤشر"
            score={uii ? uii.final_score : unavailableLabel()}
            bandAr={uii ? uiiBandLabelAr(uii.band) : undefined}
            bandStyle={uii ? uiiBandBadgeStyle(uii.band) : undefined}
          />
        </Section>

        <Section title="تنبيهات القرار">
          <DecisionBlock
            decision={decision}
            loading={decisionLoading}
            error={decisionError}
          />
        </Section>

        <Section title="عدسة الإجراء البلدي">
          <p className="text-sm leading-relaxed text-slate-400">
            قد تتطلب المشاريع عالية الأثر تخطيطًا مروريًا، تواصلًا مع السكان، أو مراجعة
            تنسيقية.
          </p>
        </Section>

        <Section title="تفاصيل المشروع">
          <dl>
            <InfoRow label="رقم المشروع" value={project.project_id} />
            <InfoRow label="نوع المشروع" value={projectTypeLabelAr(project.project_type)} />
            <InfoRow
              label="الجهة"
              value={agencyLabelAr(operational?.agency ?? null, project.project_type)}
            />
            <InfoRow label="الحالة" value={projectStatusLabelAr(project.status)} />
            <InfoRow label="الأولوية" value={projectPriorityLabelAr(project.priority)} />
            <InfoRow label="الطريق المرتبط" value={project.road_id} />
            <InfoRow
              label="الفترة المخططة"
              value={formatProjectDateRange(operational?.planned_start, operational?.planned_end)}
            />
            <InfoRow
              label="تصنيف UII"
              value={uii ? uiiBandLabelAr(uii.band) : unavailableLabel()}
            />
          </dl>
        </Section>
      </PanelShell>
    )
  }

  if (selection.type === 'facility') {
    const { facility } = selection
    return (
      <PanelShell
        title={facility.facility_name ?? facility.facility_id}
        subtitle={facility.facility_id}
        onClose={onClose}
      >
        {facility.facility_type ? (
          <MetaBadge label={`نوع المرفق: ${facilityTypeLabelAr(facility.facility_type)}`} />
        ) : null}
        <Section title="التعرض العام">
          <p className="text-sm leading-relaxed text-slate-400">
            يُستخدم هذا المرفق لفهم التعرض العام أثناء تنفيذ المشاريع.
          </p>
        </Section>
        <Section title="تفاصيل المرفق">
          <dl>
            <InfoRow label="اسم المرفق" value={facility.facility_name} />
            <InfoRow label="نوع المرفق" value={facilityTypeLabelAr(facility.facility_type)} />
            <InfoRow label="الطريق المرتبط" value={facility.road_id} />
          </dl>
        </Section>
      </PanelShell>
    )
  }

  const { district } = selection
  return (
    <PanelShell title={district.district_name} subtitle="سياق الحي" onClose={onClose}>
      <Section title="السياق الجغرافي">
        <p className="text-sm leading-relaxed text-slate-400">
          توفر تسميات الأحياء سياقًا جغرافيًا لأنماط موثوقية الطرق وأثر المشاريع.
        </p>
      </Section>
      <Section title="إحداثيات المركز">
        <dl>
          <InfoRow label="اسم الحي" value={district.district_name} />
          <InfoRow label="خط العرض" value={district.centroid.lat.toFixed(5)} />
          <InfoRow label="خط الطول" value={district.centroid.lng.toFixed(5)} />
        </dl>
      </Section>
    </PanelShell>
  )
}
