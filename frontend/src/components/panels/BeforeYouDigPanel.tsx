import {
  MAP_BEFORE_YOU_DIG_CTA_AR,
  MAP_BEFORE_YOU_DIG_NEXT_AR,
  MAP_BEFORE_YOU_DIG_NEXT_HINT_AR,
  districtLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
  unavailableLabel,
  uriBandLabelAr,
  uoiBandLabelAr,
} from '../../lib/displayLabels'
import { decisionFlagLabelAr } from '../../lib/decisionLabels'
import { uriBandBadgeStyle } from '../../lib/mapStyles'
import type {
  FacilityGeoResponse,
  ProjectGeoResponse,
  RoadDecisionInsight,
  RoadGeoResponse,
  UOIPairResult,
  URIResult,
} from '../../types/api'

interface BeforeYouDigPanelProps {
  open: boolean
  onClose: () => void
  selectedRoad: RoadGeoResponse | null
  uri: URIResult | null
  roadDecision: RoadDecisionInsight | null
  relatedProjects: ProjectGeoResponse[]
  relatedFacilities: FacilityGeoResponse[]
  strongOpportunities: UOIPairResult[]
  uoiLoading: boolean
  uoiAvailable: boolean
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
  uoiLoading,
  uoiAvailable,
}: BeforeYouDigPanelProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/70 p-3 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="before-you-dig-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-700 bg-[#0c1526] shadow-2xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-800 px-4 py-3">
          <div>
            <p className="text-xs font-semibold text-amber-300/90">مدخل التحضير</p>
            <h2 id="before-you-dig-title" className="mt-1 text-xl font-bold text-slate-50">
              {MAP_BEFORE_YOU_DIG_CTA_AR}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:border-slate-500"
          >
            إغلاق
          </button>
        </header>

        <div className="space-y-4 px-4 py-4">
          {!selectedRoad ? (
            <div className="rounded-lg border border-amber-800/50 bg-amber-950/30 px-4 py-3 text-sm leading-relaxed text-amber-100">
              اختر طريقًا أولًا من الخريطة أو قائمة الطرق قبل فتح سياق «قبل أن تحفر».
              لا يتم اختيار طريق تلقائيًا.
            </div>
          ) : (
            <>
              <section className="space-y-2">
                <p className="text-sm font-semibold text-slate-300">الطريق المحدد</p>
                <p className="text-lg font-bold text-slate-50">
                  {roadNameLabelAr(selectedRoad.road_name)}
                </p>
                <p className="font-mono text-xs text-slate-500">{selectedRoad.road_id}</p>
                <p className="text-sm text-slate-400">
                  {districtLabelAr(selectedRoad.district)}
                </p>
                {uri ? (
                  <span
                    className="inline-block rounded-md px-2.5 py-1 text-xs font-semibold text-white"
                    style={uriBandBadgeStyle(uri.band)}
                  >
                    URI {uri.final_score} · {uriBandLabelAr(uri.band)}
                  </span>
                ) : (
                  <p className="text-sm text-slate-500">{unavailableLabel()}</p>
                )}
                {roadDecision ? (
                  <p className="text-sm text-slate-300">
                    إشارة الطريق:{' '}
                    <span className="font-medium">
                      {decisionFlagLabelAr(roadDecision.primary_flag)}
                    </span>
                  </p>
                ) : null}
              </section>

              <section>
                <p className="text-sm font-semibold text-slate-300">
                  المشاريع المرتبطة ({relatedProjects.length})
                </p>
                <ul className="mt-2 space-y-1.5">
                  {relatedProjects.length === 0 ? (
                    <li className="text-sm text-slate-500">لا توجد مشاريع مرتبطة.</li>
                  ) : (
                    relatedProjects.map((project) => (
                      <li
                        key={project.project_id}
                        className="rounded-md border border-slate-800 bg-slate-950/50 px-3 py-2 text-sm text-slate-200"
                      >
                        <span className="font-mono text-xs text-slate-500">
                          {project.project_id}
                        </span>
                        <span className="mt-0.5 block">
                          {projectTypeLabelAr(project.project_type)}
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              </section>

              <section>
                <p className="text-sm font-semibold text-slate-300">
                  المرافق المرتبطة ({relatedFacilities.length})
                </p>
                <ul className="mt-2 space-y-1.5">
                  {relatedFacilities.length === 0 ? (
                    <li className="text-sm text-slate-500">لا توجد مرافق مرتبطة.</li>
                  ) : (
                    relatedFacilities.map((facility) => (
                      <li
                        key={facility.facility_id}
                        className="rounded-md border border-slate-800 bg-slate-950/50 px-3 py-2 text-sm text-slate-200"
                      >
                        {facility.facility_name ?? facility.facility_id}
                      </li>
                    ))
                  )}
                </ul>
              </section>

              <section>
                <p className="text-sm font-semibold text-slate-300">
                  فرص التنسيق القوية
                </p>
                {uoiLoading ? (
                  <p className="mt-2 text-sm text-slate-400">
                    جاري تحميل معلومات التنسيق…
                  </p>
                ) : !uoiAvailable ? (
                  <p className="mt-2 text-sm text-slate-500">
                    نتائج UOI غير متاحة حاليًا.
                  </p>
                ) : strongOpportunities.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-500">
                    لا توجد فرص تنسيق قوية مرتجعة لهذا الطريق في النتائج الحالية.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1.5">
                    {strongOpportunities.slice(0, 5).map((pair) => (
                      <li
                        key={`${pair.project_id_a}-${pair.project_id_b}`}
                        className="rounded-md border border-violet-900/40 bg-violet-950/20 px-3 py-2 text-sm text-violet-100"
                      >
                        {pair.project_id_a} ↔ {pair.project_id_b} · UOI{' '}
                        {pair.final_score} · {uoiBandLabelAr(pair.band)}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <p className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-3 text-sm leading-relaxed text-slate-300">
                الخطوة التالية هي اختبار مشروع مقترح على هذا الطريق قبل الموافقة على
                التصريح. لا تُحسب هنا درجات افتراضية، ولا يُعرض قرار بوابة تصريح وهمي.
              </p>
            </>
          )}

          <div className="border-t border-slate-800 pt-4">
            <button
              type="button"
              disabled
              title={MAP_BEFORE_YOU_DIG_NEXT_HINT_AR}
              className="w-full cursor-not-allowed rounded-lg border border-slate-700 bg-slate-900/80 px-4 py-3 text-sm font-semibold text-slate-500"
            >
              {MAP_BEFORE_YOU_DIG_NEXT_AR}
            </button>
            <p className="mt-2 text-center text-[11px] text-slate-500">
              {MAP_BEFORE_YOU_DIG_NEXT_HINT_AR}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
