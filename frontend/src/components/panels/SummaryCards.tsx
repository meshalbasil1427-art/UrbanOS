import type { UIIResult, URIResult } from '../../types/api'

interface SummaryCardsProps {
  counts: Record<string, number> | null
  uriByRoadId: Map<string, URIResult>
  uiiByProjectId: Map<string, UIIResult>
}

function countHighImpactProjects(uiiByProjectId: Map<string, UIIResult>): number {
  let total = 0
  for (const record of uiiByProjectId.values()) {
    if (
      record.band === 'High' ||
      record.band === 'Severe' ||
      record.band === 'Critical'
    ) {
      total += 1
    }
  }
  return total
}

function countRoadsNeedingFollowUp(uriByRoadId: Map<string, URIResult>): number {
  let total = 0
  for (const record of uriByRoadId.values()) {
    if (
      record.band === 'Critical' ||
      record.band === 'Poor' ||
      record.band === 'Fair'
    ) {
      total += 1
    }
  }
  return total
}

function MetricCard({
  label,
  value,
  hint,
  accent,
  border,
  emphasis,
}: {
  label: string
  value: number | string
  hint: string
  accent: string
  border: string
  emphasis?: boolean
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border bg-gradient-to-br ${accent} ${border} ${
        emphasis ? 'from-slate-900 to-slate-950' : 'from-slate-900/95 to-slate-950'
      } px-4 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]`}
    >
      <p className="text-sm font-medium text-slate-400">{label}</p>
      <p className="mt-1.5 text-3xl font-bold tabular-nums tracking-tight text-slate-50">
        {value}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">{hint}</p>
    </div>
  )
}

export function SummaryCards({
  counts,
  uriByRoadId,
  uiiByProjectId,
}: SummaryCardsProps) {
  if (!counts) {
    return null
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3 2xl:grid-cols-6">
        <MetricCard
          label="الطرق المراقبة"
          value={counts.roads ?? 0}
          hint="ممرات موثوقية URI"
          accent="from-cyan-500/15 to-transparent"
          border="border-cyan-500/25"
        />
        <MetricCard
          label="المشاريع النشطة"
          value={counts.projects ?? 0}
          hint="مشاريع بنية تحتية"
          accent="from-amber-500/15 to-transparent"
          border="border-amber-500/25"
        />
        <MetricCard
          label="المرافق المتأثرة"
          value={counts.facilities ?? 0}
          hint="نقاط التعرض العام"
          accent="from-slate-500/15 to-transparent"
          border="border-slate-600/30"
        />
        <MetricCard
          label="الأحياء المغطاة"
          value={counts.districts ?? 0}
          hint="سياق جغرافي"
          accent="from-violet-500/15 to-transparent"
          border="border-violet-500/25"
        />
        <MetricCard
          label="مشاريع عالية الأثر"
          value={countHighImpactProjects(uiiByProjectId)}
          hint="تصنيف UII: عالٍ / شديد / حرج"
          accent="from-orange-500/15 to-transparent"
          border="border-orange-500/30"
          emphasis
        />
        <MetricCard
          label="طرق تحتاج متابعة"
          value={countRoadsNeedingFollowUp(uriByRoadId)}
          hint="تصنيف URI: حرجة / ضعيفة / متوسطة"
          accent="from-red-500/15 to-transparent"
          border="border-red-500/30"
          emphasis
        />
      </div>
    </div>
  )
}
