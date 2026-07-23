import type { ProjectConflictOpportunity } from '../../lib/conflictUtils'

function ProjectColumn({
  label,
  side,
}: {
  label: string
  side: ProjectConflictOpportunity['projectA']
}) {
  return (
    <div className="min-w-0 flex-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-content)] p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">{label}</p>
      <p className="mt-2 text-base font-bold text-[var(--text-primary)]">{side.typeLabelAr}</p>
      <dl className="mt-3 space-y-2 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--text-muted)]">الجهة</dt>
          <dd className="text-left font-medium text-[var(--text-primary)]">{side.agencyLabelAr}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--text-muted)]">الفترة</dt>
          <dd className="text-left font-mono text-xs text-[var(--text-secondary)]">{side.dateLabel}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--text-muted)]">الحالة</dt>
          <dd className="text-left text-[var(--text-secondary)]">{side.statusLabel}</dd>
        </div>
      </dl>
    </div>
  )
}

function uoiScoreStyle(score: number): string {
  if (score >= 85) return 'border-[var(--border-danger)] bg-[var(--surface-danger)] text-[var(--status-danger)]'
  if (score >= 70) return 'border-[var(--border-warning)] bg-[var(--surface-warning)] text-[#a76812]'
  if (score >= 50) return 'border-[var(--brand-primary)] bg-[var(--brand-soft)] text-[var(--brand-dark)]'
  return 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)]'
}

export function ConflictOpportunityCard({
  opportunity,
}: {
  opportunity: ProjectConflictOpportunity
}) {
  const isUoi = opportunity.source === 'uoi'

  return (
    <article className="overflow-hidden rounded-2xl border border-[var(--border-warning)] bg-gradient-to-br from-[var(--border-default)] via-[var(--border-default)] to-[#a76812] shadow-lg shadow-[#a76812]">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-warning)] bg-[var(--surface-warning)] px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#a76812]">
            {isUoi ? 'فرصة تنسيق بين المشاريع' : 'مطابقة أولية للمراجعة'}
          </p>
          <h3 className="mt-1 text-xl font-bold text-[var(--text-primary)]">{opportunity.roadNameAr}</h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{opportunity.roadContextAr}</p>
        </div>
        {isUoi && opportunity.uoiScore !== null ? (
          <div
            className={`shrink-0 rounded-xl border px-4 py-3 text-center ${uoiScoreStyle(opportunity.uoiScore)}`}
          >
            <p className="text-xs font-medium opacity-80">درجة فرصة التنسيق</p>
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
          <span className="rounded-full border border-[var(--border-warning)] bg-[var(--surface-warning)] px-3 py-1.5 text-sm font-bold text-[#a76812]">
            ↔
          </span>
        </div>
        <ProjectColumn label="المشروع الثاني" side={opportunity.projectB} />
      </div>

      <footer className="space-y-3 border-t border-[var(--border-default)] bg-[var(--bg-content)] px-5 py-4">
        <div>
          <p className="text-xs font-semibold text-[var(--text-muted)]">لماذا يهم؟</p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">{opportunity.whyItMatters}</p>
        </div>
        <div className="rounded-lg border border-[var(--border-warning)] bg-[var(--surface-warning)] px-4 py-3">
          <p className="text-sm font-medium leading-relaxed text-[#a76812]">
            {opportunity.reviewNote}
          </p>
        </div>
      </footer>
    </article>
  )
}
