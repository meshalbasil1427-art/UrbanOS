import {
  PHASED_JOURNEY_NOTE_AR,
  PROTOTYPE_DISCLAIMER_AR,
  districtLabelAr,
  formatDatasetCountsAr,
  roadNameLabelAr,
  unavailableLabel,
} from '../../lib/displayLabels'
import { roadReliabilityStatusAr } from '../../lib/mapCopy'
import { RiyadhSkyline } from '../layout/RiyadhSkyline'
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
  onOpenMap: () => void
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
  onOpenMap,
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
  const r003 = roads.find((road) => road.road_id === 'R003')
  const p007 = projects.find((project) => project.project_id === 'P007')
  const p008 = projects.find((project) => project.project_id === 'P008')
  const p031 = projects.find((project) => project.project_id === 'P031')
  const r013 = roads.find((road) => road.road_id === 'R013')
  const p031Impact = p031 ? uiiByProjectId.get(p031.project_id) : undefined
  const r013Reliability = r013 ? uriByRoadId.get(r013.road_id) : undefined

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-6 md:py-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-center gap-3">
          <RiyadhSkyline className="hidden h-12 w-20 shrink-0 opacity-80 sm:block" />
          <div>
            <p className="text-sm font-semibold text-[var(--brand-primary)]">
              منصة راصد — لوحة القرار البلدي
            </p>
            <h1 className="mt-1 max-w-3xl text-2xl font-bold tracking-tight text-[var(--text-primary)] md:text-3xl">
              ابدأ بالحالة التي تتطلب المراجعة الآن
            </h1>
          </div>
        </div>
        <div className="flex flex-col items-start gap-3 lg:items-end">
          <p className="max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
            قراءة تشغيلية من البيانات المتاحة لتحديد الأولوية، ثم الانتقال إلى
            الأدلة والتنسيق وتقييم ما قبل التنفيذ.
          </p>
          <button
            type="button"
            onClick={onOpenMap}
            className="shrink-0 rounded-xl border border-[var(--brand-primary)] bg-[var(--surface-primary)] px-4 py-2.5 text-sm font-bold text-[var(--brand-dark)] transition hover:bg-[var(--brand-soft)]"
          >
            فتح الخريطة التشغيلية
          </button>
        </div>
      </header>

      <section className="mt-5 overflow-hidden rounded-2xl border border-[var(--border-warning)] bg-[var(--surface-selected)] shadow-[0_2px_4px_rgba(30,41,37,0.04),0_18px_44px_rgba(30,41,37,0.08)]">
        <div className="grid gap-6 p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[var(--border-warning)] bg-[var(--surface-warning)] px-3 py-1 text-xs font-bold text-[#a76812]">
                ما يتطلب الانتباه الآن
              </span>
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                أولوية للمراجعة البلدية
              </span>
            </div>

            {priorityRoad ? (
              <>
                <h2 className="mt-4 text-2xl font-bold text-[var(--text-primary)] md:text-3xl">
                  {roadNameLabelAr(priorityRoad.road_name)}
                </h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {districtLabelAr(priorityRoad.district)} · {priorityRoad.road_id}
                </p>
                <p className="mt-4 max-w-2xl text-base font-semibold leading-relaxed text-[var(--text-primary)]">
                  راجع توقيت المشاريع وخطة إدارة الحركة قبل أي أعمال جديدة على
                  الطريق.
                </p>
              </>
            ) : (
              <p className="mt-4 text-base text-[var(--text-secondary)]">
                لا تتوفر حالة طريق قابلة للمراجعة حاليًا.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 md:min-w-80">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-content)] p-4">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                موثوقية الطريق
              </p>
              {priorityUri ? (
                <>
                  <p className="mt-2 tabular-nums text-[var(--brand-dark)]" dir="ltr">
                    <span className="text-4xl font-bold tracking-tight">
                      {priorityUri.final_score}
                    </span>
                    <span className="mr-1 text-xs text-[var(--text-secondary)]">/100</span>
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#a76812]">
                    {roadReliabilityStatusAr(priorityUri.final_score)}
                  </p>
                </>
              ) : (
                <p className="mt-3 text-sm font-semibold text-[var(--text-secondary)]">
                  {unavailableLabel()}
                </p>
              )}
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-content)] p-4">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                المشاريع المرتبطة
              </p>
              <p className="mt-2 text-4xl font-bold text-[var(--brand-dark)]">
                {priorityProjectCount}
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">مشاريع قائمة</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-content)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-7">
          <p className="text-sm text-[var(--text-secondary)]">
            الخطوة التالية: افتح الحالة، افحص أثر المشاريع، ثم راجع فرصة التنسيق.
          </p>
          <button
            type="button"
            disabled={!priorityRoad}
            onClick={() => {
              if (priorityRoad) onOpenPriorityRoad(priorityRoad.road_id)
            }}
            className="shrink-0 rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-bold text-[var(--text-inverse)] transition hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            افتح حالة {priorityRoad?.road_id ?? 'الطريق'} على الخريطة
          </button>
        </div>
      </section>

      <section className="mt-5" aria-labelledby="verified-cases-title">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--brand-primary)]">حالات موثقة داخل النموذج</p>
            <h2 id="verified-cases-title" className="mt-1 text-lg font-bold text-[var(--text-primary)]">اختر رحلة القرار التالية</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="text-xs font-semibold text-[var(--brand-primary)] transition hover:text-[var(--brand-dark)]"
          >
            فتح الخريطة الكاملة ←
          </button>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {r003 ? (
            <button type="button" onClick={() => onOpenPriorityRoad('R003')} className="rounded-xl border border-[var(--border-warning)] bg-[var(--surface-warning)] p-4 text-right transition hover:border-[var(--border-warning)] focus-visible:outline-2 focus-visible:outline-[var(--border-warning)]">
              <p className="text-[11px] font-bold text-[#a76812]">مراجعة طريق · R003</p>
              <h3 className="mt-2 text-sm font-bold text-[var(--text-primary)]">حالة R003: طريق أبي بكر الصديق</h3>
              <p className="mt-2 text-xs text-[var(--text-secondary)]">موثوقية {uriByRoadId.get('R003')?.final_score ?? unavailableLabel()} من 100 · افتح الأدلة وخطة الحركة.</p>
            </button>
          ) : null}
          {p007 && p008 ? (
            <button type="button" onClick={() => onOpenCoordination('P007', 'P008')} className="rounded-xl border border-[var(--brand-primary)] bg-[var(--brand-soft)] p-4 text-right transition hover:border-[var(--brand-primary)] focus-visible:outline-2 focus-visible:outline-[var(--border-focus)]">
              <p className="text-[11px] font-bold text-[var(--brand-dark)]">فرصة تنسيق · P007 + P008</p>
              <h3 className="mt-2 text-sm font-bold text-[var(--text-primary)]">تحسين تقاطعات + إصلاح خط رئيسي</h3>
              <p className="mt-2 text-xs text-[var(--text-secondary)]">المحور نفسه وفترة متقاربة · راجع النافذة المشتركة.</p>
            </button>
          ) : null}
          {p031 ? (
            <button type="button" onClick={() => onOpenProject('P031')} className="rounded-xl border border-[color-mix(in srgb, var(--status-relation) 40%, transparent)] bg-[color-mix(in srgb, var(--status-relation) 12%, var(--surface-primary))] p-4 text-right transition hover:border-[color-mix(in srgb, var(--status-relation) 40%, transparent)] focus-visible:outline-2 focus-visible:outline-[color-mix(in srgb, var(--status-relation) 40%, transparent)]">
              <p className="text-[11px] font-bold text-[var(--status-relation)]">أثر مشروع · P031</p>
              <h3 className="mt-2 text-sm font-bold text-[var(--text-primary)]">توسعة الطريق في حي العارض</h3>
              <p className="mt-2 text-xs text-[var(--text-secondary)]">أثر {p031Impact?.final_score ?? unavailableLabel()} من 100 · افحص نطاق التأثر والمرافق.</p>
            </button>
          ) : null}
          {r013 ? (
            <button type="button" onClick={() => onOpenPriorityRoad('R013')} className="rounded-xl border border-[var(--border-danger)] bg-[var(--surface-danger)] p-4 text-right transition hover:border-[var(--border-danger)] focus-visible:outline-2 focus-visible:outline-[var(--border-danger)]">
              <p className="text-[11px] font-bold text-[var(--status-danger)]">ما قبل التنفيذ · R013</p>
              <h3 className="mt-2 text-sm font-bold text-[var(--text-primary)]">المحور الرئيسي بحي العارض</h3>
              <p className="mt-2 text-xs text-[var(--text-secondary)]">موثوقية {r013Reliability?.final_score ?? unavailableLabel()} من 100 · المسار التقريبي مخفي حتى توفر هندسة موثوقة.</p>
            </button>
          ) : null}
        </div>
      </section>

      <nav className="mt-4 flex flex-wrap gap-2" aria-label="مسارات المراجعة المساندة">
        {SECONDARY_CAPABILITIES.map((capability) => <button key={capability.step} type="button" onClick={() => onNavigate(capability.step)} className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--brand-primary)]">{capability.title}</button>)}
      </nav>

      <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="rounded-xl border border-[var(--brand-primary)] bg-[var(--brand-soft)] px-4 py-3">
          <p className="text-sm leading-relaxed text-[var(--brand-dark)]">
            {PHASED_JOURNEY_NOTE_AR}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-4 py-3 lg:min-w-80">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${apiConnected ? 'bg-[var(--surface-success)]' : 'bg-[var(--surface-danger)]'}`}
            />
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              {apiConnected ? 'البيانات متصلة وجاهزة للمراجعة' : 'الخدمة غير متصلة'}
            </p>
          </div>
          {counts ? (
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {formatDatasetCountsAr(counts)}
            </p>
          ) : null}
        </div>
      </div>

      <p className="mt-5 text-xs leading-relaxed text-[var(--text-muted)]">
        {PROTOTYPE_DISCLAIMER_AR}
      </p>
    </div>
  )
}
