import { PROTOTYPE_DISCLAIMER_AR } from '../../lib/displayLabels'
import { SummaryCards } from '../panels/SummaryCards'
import type { UIIResult, URIResult } from '../../types/api'

interface OverviewViewProps {
  counts: Record<string, number>
  uriByRoadId: Map<string, URIResult>
  uiiByProjectId: Map<string, UIIResult>
  onStartPriorities: () => void
}

export function OverviewView({
  counts,
  uriByRoadId,
  uiiByProjectId,
  onStartPriorities,
}: OverviewViewProps) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-50">
          منصة راصد — لوحة القرار البلدي
        </h1>
        <p className="text-xl text-slate-300">
          تحليل أثر مشاريع البنية التحتية على الحركة المرورية وجودة الحياة
        </p>
        <p className="max-w-3xl text-base leading-relaxed text-slate-400">
          تحوّل المنصة بيانات الطرق والمشاريع والبلاغات والمرافق إلى مؤشرات قابلة
          للتفسير تساعد البلدية على تحديد أولويات المراجعة والتنسيق والتواصل.
        </p>
      </div>

      <div className="mt-8">
        <SummaryCards
          counts={counts}
          uriByRoadId={uriByRoadId}
          uiiByProjectId={uiiByProjectId}
        />
      </div>

      <div className="mt-8 flex flex-col items-start gap-4">
        <button
          type="button"
          onClick={onStartPriorities}
          className="rounded-xl bg-sky-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-sky-900/30 transition hover:bg-sky-500"
        >
          ابدأ من أولويات المراجعة
        </button>
        <p className="text-sm text-slate-500">{PROTOTYPE_DISCLAIMER_AR}</p>
      </div>
    </div>
  )
}
