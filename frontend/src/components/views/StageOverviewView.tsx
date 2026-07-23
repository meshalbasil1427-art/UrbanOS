import {
  PHASED_JOURNEY_NOTE_AR,
  PROTOTYPE_DISCLAIMER_AR,
  districtLabelAr,
  formatDatasetCountsAr,
  roadNameLabelAr,
  unavailableLabel,
} from '../../lib/displayLabels'
import { roadReliabilityStatusAr } from '../../lib/mapCopy'
import type { ProductStep } from '../../lib/productSteps'
import type {
  ProjectGeoResponse,
  RoadGeoResponse,
  UIIResult,
  URIResult,
} from '../../types/api'

const VERIFIED_DEMO_ROAD_ID = 'R003'

const SECONDARY_CAPABILITIES: {
  title: string
  description: string
  step: ProductStep
}[] = [
  {
    title: 'جواز الشارع',
    description: 'سياق الطريق ومشاريعه ومرافقه في ملف موحّد.',
    step: 'roadFile',
  },
  {
    title: 'فرص التنسيق',
    description: 'مراجعة الأزواج القابلة للتنسيق بين الجهات.',
    step: 'conflicts',
  },
  {
    title: 'أثر المشروع',
    description: 'فهم مستوى الأثر وإشارات المراجعة المرورية.',
    step: 'trafficImpact',
  },
]

function resolvePriorityRoad(
  roads: RoadGeoResponse[],
  uriByRoadId: Map<string, URIResult>,
): RoadGeoResponse | null {
  const verifiedRoad = roads.find(
    (road) => road.road_id === VERIFIED_DEMO_ROAD_ID,
  )
  if (verifiedRoad) return verifiedRoad

  let priorityRoad: RoadGeoResponse | null = null
  let lowestScore = Number.POSITIVE_INFINITY
  for (const road of roads) {
    const score = uriByRoadId.get(road.road_id)?.final_score
    if (score != null && score < lowestScore) {
      priorityRoad = road
      lowestScore = score
    }
  }
  return priorityRoad ?? roads[0] ?? null
}

interface StageOverviewViewProps {
  apiConnected: boolean
  counts: Record<string, number> | null
  roads: RoadGeoResponse[]
  projects: ProjectGeoResponse[]
  uriByRoadId: Map<string, URIResult>
  uiiByProjectId: Map<string, UIIResult>
  onNavigate: (step: ProductStep) => void
  onOpenPriorityRoad: (roadId: string) => void
  onOpenProject: (projectId: string) => void
  onOpenCoordination: (projectIdA: string, projectIdB: string) => void
}

export function StageOverviewView({
  apiConnected,
  counts,
  roads,
  projects,
  uriByRoadId,
  uiiByProjectId,
  onNavigate,
  onOpenPriorityRoad,
  onOpenProject,
  onOpenCoordination,
}: StageOverviewViewProps) {
  const priorityRoad = resolvePriorityRoad(roads, uriByRoadId)
  const priorityUri = priorityRoad
    ? uriByRoadId.get(priorityRoad.road_id)
    : undefined
  let priorityProjectCount = 0
  if (priorityRoad) {
    for (const project of projects) {
      if (project.road_id === priorityRoad.road_id) priorityProjectCount += 1
    }
  }
  const p031 = projects.find((project) => project.project_id === 'P031')
  const r013 = roads.find((road) => road.road_id === 'R013')
  const p031Impact = p031 ? uiiByProjectId.get(p031.project_id) : undefined
  const r013Reliability = r013 ? uriByRoadId.get(r013.road_id) : undefined

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-6 md:py-8">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold text-sky-300">
            منصة راصد — لوحة القرار البلدي
          </p>
          <h1 className="mt-1 max-w-3xl text-2xl font-bold tracking-tight text-slate-50 md:text-3xl">
            ابدأ بالحالة التي تتطلب المراجعة الآن
          </h1>
        </div>
        <p className="max-w-xl text-sm leading-relaxed text-slate-400">
          قراءة تشغيلية من البيانات المتاحة لتحديد الأولوية، ثم الانتقال إلى
          الأدلة والتنسيق وتقييم ما قبل التنفيذ.
        </p>
      </header>

      <section className="mt-5 overflow-hidden rounded-2xl border border-amber-400/35 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.16),transparent_42%),linear-gradient(135deg,rgba(8,21,43,0.96),rgba(15,23,42,0.9))] shadow-[0_20px_55px_rgba(2,8,23,0.35)]">
        <div className="grid gap-6 p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-amber-300/35 bg-amber-400/10 px-3 py-1 text-xs font-bold text-amber-200">
                ما يتطلب الانتباه الآن
              </span>
              <span className="text-xs font-semibold text-slate-400">
                أولوية للمراجعة البلدية
              </span>
            </div>

            {priorityRoad ? (
              <>
                <h2 className="mt-4 text-2xl font-bold text-white md:text-3xl">
                  {roadNameLabelAr(priorityRoad.road_name)}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  {districtLabelAr(priorityRoad.district)} · {priorityRoad.road_id}
                </p>
                <p className="mt-4 max-w-2xl text-base font-semibold leading-relaxed text-slate-100">
                  راجع توقيت المشاريع وخطة إدارة الحركة قبل أي أعمال جديدة على
                  الطريق.
                </p>
              </>
            ) : (
              <p className="mt-4 text-base text-slate-300">
                لا تتوفر حالة طريق قابلة للمراجعة حاليًا.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 md:min-w-80">
            <div className="rounded-xl border border-white/10 bg-slate-950/40 p-4">
              <p className="text-xs font-semibold text-slate-400">
                موثوقية الطريق
              </p>
              {priorityUri ? (
                <>
                  <p className="mt-2 tabular-nums text-white" dir="ltr">
                    <span className="text-4xl font-bold tracking-tight">
                      {priorityUri.final_score}
                    </span>
                    <span className="mr-1 text-xs text-slate-400">/100</span>
                  </p>
                  <p className="mt-1 text-xs font-semibold text-amber-200">
                    {roadReliabilityStatusAr(priorityUri.final_score)}
                  </p>
                </>
              ) : (
                <p className="mt-3 text-sm font-semibold text-slate-300">
                  {unavailableLabel()}
                </p>
              )}
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-950/40 p-4">
              <p className="text-xs font-semibold text-slate-400">
                المشاريع المرتبطة
              </p>
              <p className="mt-2 text-4xl font-bold text-white">
                {priorityProjectCount}
              </p>
              <p className="mt-1 text-xs text-slate-400">مشاريع قائمة</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 bg-slate-950/25 px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-7">
          <p className="text-sm text-slate-300">
            الخطوة التالية: افتح الحالة، افحص أثر المشاريع، ثم راجع فرصة التنسيق.
          </p>
          <button
            type="button"
            disabled={!priorityRoad}
            onClick={() => {
              if (priorityRoad) onOpenPriorityRoad(priorityRoad.road_id)
            }}
            className="shrink-0 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            افتح حالة {priorityRoad?.road_id ?? 'الطريق'} على الخريطة
          </button>
        </div>
      </section>

      <section className="mt-5" aria-labelledby="verified-cases-title">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-sky-300">حالات موثقة داخل النموذج</p>
            <h2 id="verified-cases-title" className="mt-1 text-lg font-bold text-slate-100">اختر رحلة القرار التالية</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="text-xs font-semibold text-sky-300 transition hover:text-sky-200"
          >
            فتح الخريطة الكاملة ←
          </button>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <button type="button" onClick={() => onOpenPriorityRoad('R003')} className="rounded-xl border border-amber-500/35 bg-amber-950/15 p-4 text-right transition hover:border-amber-300/70 focus-visible:outline-2 focus-visible:outline-amber-300">
            <p className="text-[11px] font-bold text-amber-200">مراجعة طريق · R003</p>
            <h3 className="mt-2 text-sm font-bold text-slate-100">حالة R003: طريق أبي بكر الصديق</h3>
            <p className="mt-2 text-xs text-slate-400">موثوقية {uriByRoadId.get('R003')?.final_score ?? unavailableLabel()} من 100 · افتح الأدلة وخطة الحركة.</p>
          </button>
          <button type="button" onClick={() => onOpenCoordination('P007', 'P008')} className="rounded-xl border border-cyan-500/35 bg-cyan-950/15 p-4 text-right transition hover:border-cyan-300/70 focus-visible:outline-2 focus-visible:outline-cyan-300">
            <p className="text-[11px] font-bold text-cyan-200">فرصة تنسيق · P007 + P008</p>
            <h3 className="mt-2 text-sm font-bold text-slate-100">تحسين تقاطعات + إصلاح خط رئيسي</h3>
            <p className="mt-2 text-xs text-slate-400">المحور نفسه وفترة متقاربة · راجع النافذة المشتركة.</p>
          </button>
          <button type="button" onClick={() => onOpenProject('P031')} disabled={!p031} className="rounded-xl border border-violet-500/35 bg-violet-950/15 p-4 text-right transition hover:border-violet-300/70 focus-visible:outline-2 focus-visible:outline-violet-300 disabled:opacity-45">
            <p className="text-[11px] font-bold text-violet-200">أثر مشروع · P031</p>
            <h3 className="mt-2 text-sm font-bold text-slate-100">توسعة الطريق في حي العارض</h3>
            <p className="mt-2 text-xs text-slate-400">أثر {p031Impact?.final_score ?? unavailableLabel()} من 100 · افحص نطاق التأثر والمرافق.</p>
          </button>
          <button type="button" onClick={() => onOpenPriorityRoad('R013')} disabled={!r013} className="rounded-xl border border-rose-500/35 bg-rose-950/15 p-4 text-right transition hover:border-rose-300/70 focus-visible:outline-2 focus-visible:outline-rose-300 disabled:opacity-45">
            <p className="text-[11px] font-bold text-rose-200">ما قبل التنفيذ · R013</p>
            <h3 className="mt-2 text-sm font-bold text-slate-100">المحور الرئيسي بحي العارض</h3>
            <p className="mt-2 text-xs text-slate-400">موثوقية {r013Reliability?.final_score ?? unavailableLabel()} من 100 · المسار التقريبي مخفي حتى توفر هندسة موثوقة.</p>
          </button>
        </div>
      </section>

      <nav className="mt-4 flex flex-wrap gap-2" aria-label="مسارات المراجعة المساندة">
        {SECONDARY_CAPABILITIES.map((capability) => <button key={capability.step} type="button" onClick={() => onNavigate(capability.step)} className="rounded-lg border border-slate-800 bg-slate-900/45 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-sky-700/60">{capability.title}</button>)}
      </nav>

      <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="rounded-xl border border-sky-900/40 bg-sky-950/20 px-4 py-3">
          <p className="text-sm leading-relaxed text-sky-100">
            {PHASED_JOURNEY_NOTE_AR}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3 lg:min-w-80">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${apiConnected ? 'bg-emerald-400' : 'bg-rose-400'}`}
            />
            <p className="text-xs font-semibold text-slate-300">
              {apiConnected ? 'البيانات متصلة وجاهزة للمراجعة' : 'الخدمة غير متصلة'}
            </p>
          </div>
          {counts ? (
            <p className="mt-1 text-xs text-slate-500">
              {formatDatasetCountsAr(counts)}
            </p>
          ) : null}
        </div>
      </div>

      <p className="mt-5 text-xs leading-relaxed text-slate-500">
        {PROTOTYPE_DISCLAIMER_AR}
      </p>
    </div>
  )
}
