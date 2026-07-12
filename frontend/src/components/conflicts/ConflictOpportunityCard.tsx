import type { ProjectConflictOpportunity } from '../../lib/conflictUtils'

function ProjectColumn({
  label,
  side,
}: {
  label: string
  side: ProjectConflictOpportunity['projectA']
}) {
  return (
    <div className="min-w-0 flex-1 rounded-xl border border-slate-700/70 bg-slate-950/50 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-base font-bold text-slate-100">{side.typeLabelAr}</p>
      <p className="mt-1 font-mono text-xs text-slate-500">{side.projectId}</p>
      <dl className="mt-3 space-y-2 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">الجهة</dt>
          <dd className="text-left font-medium text-slate-200">{side.agencyLabelAr}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">الفترة</dt>
          <dd className="text-left font-mono text-xs text-slate-300">{side.dateLabel}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">الحالة</dt>
          <dd className="text-left text-slate-300">{side.statusLabel}</dd>
        </div>
      </dl>
    </div>
  )
}

function uoiScoreStyle(score: number): string {
  if (score >= 85) return 'border-rose-500/50 bg-rose-950/40 text-rose-100'
  if (score >= 70) return 'border-amber-500/50 bg-amber-950/40 text-amber-100'
  if (score >= 50) return 'border-sky-500/50 bg-sky-950/40 text-sky-100'
  return 'border-slate-600/50 bg-slate-900/60 text-slate-300'
}

export function ConflictOpportunityCard({
  opportunity,
}: {
  opportunity: ProjectConflictOpportunity
}) {
  const isUoi = opportunity.source === 'uoi'

  return (
    <article className="overflow-hidden rounded-2xl border border-amber-700/40 bg-gradient-to-br from-slate-900/90 via-slate-900/70 to-amber-950/20 shadow-lg shadow-amber-950/20">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-amber-800/30 bg-amber-950/15 px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-amber-300/90">
            {isUoi ? 'فرصة تنسيق — UOI' : 'مطابقة أولية للمراجعة'}
          </p>
          <h3 className="mt-1 text-xl font-bold text-slate-50">{opportunity.roadNameAr}</h3>
          <p className="mt-1 text-sm text-slate-400">{opportunity.roadContextAr}</p>
        </div>
        {isUoi && opportunity.uoiScore !== null ? (
          <div
            className={`shrink-0 rounded-xl border px-4 py-3 text-center ${uoiScoreStyle(opportunity.uoiScore)}`}
          >
            <p className="text-xs font-medium opacity-80">UOI</p>
            <p className="text-3xl font-bold tabular-nums">{opportunity.uoiScore}</p>
            {opportunity.uoiBandAr ? (
              <p className="mt-0.5 text-xs font-semibold">{opportunity.uoiBandAr}</p>
            ) : null}
          </div>
        ) : null}
      </header>

      <div className="grid gap-4 p-5 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
        <ProjectColumn label="المشروع الأول" side={opportunity.projectA} />
        <div className="flex items-center justify-center">
          <span className="rounded-full border border-amber-700/50 bg-amber-950/30 px-3 py-1.5 text-sm font-bold text-amber-200">
            ↔
          </span>
        </div>
        <ProjectColumn label="المشروع الثاني" side={opportunity.projectB} />
      </div>

      <footer className="space-y-3 border-t border-slate-800/80 bg-slate-950/40 px-5 py-4">
        <div>
          <p className="text-xs font-semibold text-slate-500">لماذا يهم؟</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-300">{opportunity.whyItMatters}</p>
        </div>
        <div className="rounded-lg border border-amber-700/30 bg-amber-950/20 px-4 py-3">
          <p className="text-sm font-medium leading-relaxed text-amber-100">
            {opportunity.reviewNote}
          </p>
        </div>
      </footer>
    </article>
  )
}
