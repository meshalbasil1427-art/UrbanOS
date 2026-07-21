import { useMemo, type ReactNode } from 'react'

import {
  decisionFlagLabelAr,
  municipalRecommendation,
  trafficReviewSectionTitle,
} from '../../lib/decisionLabels'
import {
  agencyLabelAr,
  facilityTypeLabelAr,
  formatProjectDateRange,
  projectPriorityLabelAr,
  projectStatusLabelAr,
  projectTypeLabelAr,
  PROTOTYPE_DISCLAIMER_AR,
  roadNameLabelAr,
  uiiBandLabelAr,
  unavailableLabel,
} from '../../lib/displayLabels'
import { flagBadgeClass, uiiBandBadgeStyle } from '../../lib/mapStyles'
import {
  buildImpactedRoadContexts,
  buildRoadLookup,
  facilitiesOnRoads,
  sortProjectsByUiiImpact,
  trafficRecordsForRoads,
} from '../../lib/trafficImpactUtils'
import {
  buildPreliminaryAlternativeRoads,
  buildPreliminaryExecutionWindows,
  connectionTypeLabelAr,
  trafficConditionLabelAr,
} from '../../lib/preliminaryExecutionUtils'
import type {
  FacilityGeoResponse,
  ProjectDecisionInsight,
  ProjectGeoResponse,
  ProjectResponse,
  RoadAdjacencyResponse,
  RoadGeoResponse,
  TrafficRecordResponse,
  UIIResult,
} from '../../types/api'
import type { ProductStep } from '../../lib/productSteps'

interface ProjectTrafficImpactViewProps {
  geoProjects: ProjectGeoResponse[]
  geoRoads: RoadGeoResponse[]
  facilities: FacilityGeoResponse[]
  projectsById: Map<string, ProjectResponse>
  uiiByProjectId: Map<string, UIIResult>
  roadAdjacency: RoadAdjacencyResponse[]
  roadAdjacencyAvailable: boolean
  trafficByRoadId: Map<string, TrafficRecordResponse[]>
  trafficAvailable: boolean
  selectedProjectId: string | null
  projectDecision: {
    decision: ProjectDecisionInsight | null
    loading: boolean
    error: string | null
  }
  onSelectProject: (projectId: string) => void
  onNavigate: (step: ProductStep) => void
}

function SectionCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/45 p-4">
      <h2 className="text-base font-semibold text-slate-200">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function InfoRow({ label, value }: { label: string; value: string | number | null | undefined }) {
  if (value === null || value === undefined || value === '') return null
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-800/70 py-2.5 last:border-0">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="text-left text-sm font-medium text-slate-200">{value}</dd>
    </div>
  )
}

function roadRoleLabelAr(role: 'linked' | 'affected' | 'adjacent'): string {
  switch (role) {
    case 'linked':
      return 'طريق مرتبط بالمشروع'
    case 'affected':
      return 'طريق متأثر (UII)'
    case 'adjacent':
      return 'طريق مجاور'
    default:
      return role
  }
}

function ProjectImpactDetail({
  geo,
  operational,
  uii,
  geoRoads,
  facilities,
  roadAdjacency,
  roadAdjacencyAvailable,
  trafficByRoadId,
  trafficAvailable,
  projectDecision,
}: {
  geo: ProjectGeoResponse
  operational: ProjectResponse | undefined
  uii: UIIResult | undefined
  geoRoads: RoadGeoResponse[]
  facilities: FacilityGeoResponse[]
  roadAdjacency: RoadAdjacencyResponse[]
  roadAdjacencyAvailable: boolean
  trafficByRoadId: Map<string, TrafficRecordResponse[]>
  trafficAvailable: boolean
  projectDecision: {
    decision: ProjectDecisionInsight | null
    loading: boolean
    error: string | null
  }
}) {
  const { decision, loading, error } = projectDecision
  const roadLookup = useMemo(() => buildRoadLookup(geoRoads), [geoRoads])
  const linkedRoad = roadLookup.get(geo.road_id)
  const projectType = geo.project_type ?? operational?.project_type

  const impactedRoads = useMemo(
    () =>
      buildImpactedRoadContexts({
        linkedRoadId: geo.road_id,
        affectedRoadIds: uii?.affected_road_ids ?? [],
        roadAdjacency,
      }),
    [geo.road_id, uii?.affected_road_ids, roadAdjacency],
  )

  const impactedRoadIds = impactedRoads.map((item) => item.roadId)
  const roadFacilities = useMemo(
    () => facilitiesOnRoads(facilities, impactedRoadIds),
    [facilities, impactedRoadIds],
  )

  const roadTraffic = useMemo(
    () => trafficRecordsForRoads(trafficByRoadId, impactedRoadIds),
    [trafficByRoadId, impactedRoadIds],
  )

  const executionWindows = useMemo(
    () =>
      trafficAvailable
        ? buildPreliminaryExecutionWindows(geo.road_id, trafficByRoadId)
        : [],
    [trafficAvailable, geo.road_id, trafficByRoadId],
  )

  const alternativeRoads = useMemo(
    () =>
      roadAdjacencyAvailable
        ? buildPreliminaryAlternativeRoads(geo.road_id, roadAdjacency)
        : [],
    [roadAdjacencyAvailable, geo.road_id, roadAdjacency],
  )

  const triggeredFlags = decision?.flags.filter((flag) => flag.triggered) ?? []
  const trafficFlags = triggeredFlags.filter((flag) =>
    flag.flag_type.includes('Traffic'),
  )

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-slate-50">{projectTypeLabelAr(projectType)}</h2>
        <p className="mt-1 font-mono text-sm text-slate-500">{geo.project_id}</p>
      </div>

      <SectionCard title="أ. ملخص المشروع">
        <dl>
          <InfoRow label="رقم المشروع" value={geo.project_id} />
          <InfoRow label="نوع المشروع" value={projectTypeLabelAr(projectType)} />
          <InfoRow
            label="الجهة"
            value={agencyLabelAr(operational?.agency ?? null, projectType)}
          />
          <InfoRow
            label="الحالة"
            value={projectStatusLabelAr(geo.status ?? operational?.status)}
          />
          <InfoRow label="الأولوية" value={projectPriorityLabelAr(geo.priority ?? operational?.priority)} />
          <InfoRow
            label="الفترة المخططة"
            value={formatProjectDateRange(operational?.planned_start, operational?.planned_end)}
          />
          <InfoRow
            label="الطريق المرتبط"
            value={`${roadNameLabelAr(linkedRoad?.road_name)} (${geo.road_id})`}
          />
        </dl>
      </SectionCard>

      <SectionCard title="ب. مؤشر الأثر UII">
        <div className="rounded-lg border border-slate-700/60 bg-slate-950/50 p-4">
          <p className="text-sm text-slate-500">درجة UII</p>
          <p className="mt-1 text-4xl font-bold tabular-nums text-slate-50">
            {uii ? uii.final_score : unavailableLabel()}
          </p>
          {uii ? (
            <>
              <p className="mt-3 text-sm text-slate-500">تصنيف UII</p>
              <span
                className="mt-1 inline-block rounded-md px-3 py-1 text-sm font-semibold text-white"
                style={uiiBandBadgeStyle(uii.band)}
              >
                {uiiBandLabelAr(uii.band)}
              </span>
            </>
          ) : null}
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          UII يقدّر أثر المشروع على الطريق والمرافق والحركة بناءً على البيانات المتاحة.
        </p>
      </SectionCard>

      <SectionCard title="ج. الطرق والمرافق المتأثرة">
        {impactedRoads.length === 0 ? (
          <p className="text-sm text-slate-500">لا توجد طرق مرتبطة متاحة في النموذج.</p>
        ) : (
          <ul className="space-y-2">
            {impactedRoads.map((item) => {
              const road = roadLookup.get(item.roadId)
              return (
                <li
                  key={`${item.roadId}-${item.role}`}
                  className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-slate-200">
                      {roadNameLabelAr(road?.road_name)}
                    </span>
                    <span className="text-xs text-slate-500">{roadRoleLabelAr(item.role)}</span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-slate-500">{item.roadId}</p>
                </li>
              )
            })}
          </ul>
        )}

        <div className="mt-4">
          <p className="text-sm font-medium text-slate-400">المرافق على الطرق المتأثرة</p>
          {roadFacilities.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">لا توجد مرافق مسجّلة على هذه الطرق.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {roadFacilities.map((facility) => (
                <li
                  key={facility.facility_id}
                  className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2.5 text-sm"
                >
                  <p className="font-medium text-slate-200">
                    {facility.facility_name ?? facility.facility_id}
                  </p>
                  <p className="mt-1 text-slate-400">
                    {facilityTypeLabelAr(facility.facility_type)} · {facility.road_id}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {trafficAvailable ? (
          <div className="mt-4">
            <p className="text-sm font-medium text-slate-400">بيانات مرور مسجّلة (ليست محاكاة)</p>
            {roadTraffic.size === 0 ? (
              <p className="mt-2 text-sm text-slate-500">
                لا توجد سجلات مرور للطرق المرتبطة في النموذج.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {[...roadTraffic.entries()].map(([roadId, records]) => {
                  const road = roadLookup.get(roadId)
                  const avgSpeed =
                    records.reduce((sum, record) => sum + record.average_speed, 0) /
                    records.length
                  const maxVolume = Math.max(...records.map((record) => record.traffic_volume))
                  return (
                    <li
                      key={roadId}
                      className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2.5 text-sm"
                    >
                      <p className="font-medium text-slate-200">
                        {roadNameLabelAr(road?.road_name)} ({roadId})
                      </p>
                      <p className="mt-1 text-slate-400">
                        {records.length} سجل · أقصى حجم مروري: {maxVolume} · متوسط السرعة:{' '}
                        {avgSpeed.toFixed(1)} كم/س
                      </p>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        ) : null}
      </SectionCard>

      <SectionCard title={`د. ${trafficReviewSectionTitle()}`}>
        {loading ? (
          <p className="text-sm text-slate-400">جاري تحميل إشارة المراجعة من خدمة القرار...</p>
        ) : error ? (
          <p className="text-sm text-amber-200/90">
            تعذر تحميل إشارة المراجعة: {error}
          </p>
        ) : !decision ? (
          <p className="text-sm text-slate-500">اختر مشروعًا لعرض إشارة المراجعة المرورية.</p>
        ) : (
          <div className="space-y-3">
            <div className="rounded-lg border border-amber-800/40 bg-amber-950/20 p-4">
              <p className="text-xs font-semibold text-amber-300/90">للمراجعة — ليس قرارًا نهائيًا</p>
              <p className="mt-2 text-sm text-slate-400">الإشارة الرئيسية</p>
              <span
                className={`mt-2 inline-block rounded-md px-3 py-1.5 text-xs font-semibold ${flagBadgeClass(decision.primary_flag)}`}
              >
                {decisionFlagLabelAr(decision.primary_flag)}
              </span>
              <p className="mt-3 text-sm text-slate-300">
                {municipalRecommendation(decision.primary_flag)}
              </p>
            </div>

            {(trafficFlags.length > 0 ? trafficFlags : triggeredFlags).map((flag) => (
              <div
                key={flag.flag_type}
                className="rounded-lg border border-slate-800 bg-slate-950/40 p-3"
              >
                <span
                  className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${flagBadgeClass(flag.flag_type)}`}
                >
                  {decisionFlagLabelAr(flag.flag_type)}
                </span>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{flag.explanation}</p>
              </div>
            ))}

            {triggeredFlags.length === 0 ? (
              <p className="text-sm text-slate-500">لا توجد إشارات مراجعة مفعّلة لهذا المشروع.</p>
            ) : null}
          </div>
        )}
      </SectionCard>

      <SectionCard title="هـ. نافذة تنفيذ مبدئية للمراجعة">
        {!trafficAvailable ? (
          <p className="text-sm leading-relaxed text-slate-500">
            اقتراح وقت التنفيذ يتطلب بيانات مرور مفصلة لكل ساعة.
          </p>
        ) : executionWindows.length === 0 ? (
          <p className="text-sm leading-relaxed text-slate-500">
            لا توجد سجلات مرور بالساعة للطريق المرتبط ({geo.road_id}) في النموذج
            الحالي.
          </p>
        ) : (
          <>
            <p className="text-sm text-slate-400">
              مقترحات أولية حسب البيانات المتاحة — للمراجعة وليست جدولة نهائية.
            </p>
            <ul className="mt-3 space-y-3">
              {executionWindows.map((window, index) => (
                <li
                  key={`${window.hour}-${index}`}
                  className="rounded-lg border border-orange-800/30 bg-orange-950/15 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-orange-100">
                      نافذة {index + 1}: الساعة {window.hourLabelAr}
                    </p>
                    <span className="rounded-md border border-slate-700 bg-slate-900/60 px-2 py-0.5 text-xs text-slate-400">
                      {trafficConditionLabelAr(window.congestionLevel)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-300">
                    حجم مروري: {window.trafficVolume} · سرعة متوسطة:{' '}
                    {window.averageSpeed.toFixed(1)} كم/س
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    {window.explanation}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </SectionCard>

      <SectionCard title="و. مسارات بديلة مبدئية للمراجعة">
        {!roadAdjacencyAvailable ? (
          <p className="text-sm leading-relaxed text-slate-500">
            اقتراح المسارات البديلة يتطلب بيانات شبكة طرق تفصيلية.
          </p>
        ) : alternativeRoads.length === 0 ? (
          <p className="text-sm leading-relaxed text-slate-500">
            لا توجد طرق متصلة/مجاورة مسجّلة للطريق المرتبط ({geo.road_id}) في
            النموذج.
          </p>
        ) : (
          <>
            <p className="text-sm text-slate-400">
              طرق متصلة بالطريق المرتبط في بيانات المجاورة — مقترح أولي للمراجعة
              (ليس مسارًا ملاحيًا).
            </p>
            <ul className="mt-3 space-y-3">
              {alternativeRoads.map((alternative) => {
                const road = roadLookup.get(alternative.roadId)
                return (
                  <li
                    key={alternative.roadId}
                    className="rounded-lg border border-sky-800/30 bg-sky-950/15 p-3"
                  >
                    <p className="font-semibold text-sky-100">
                      {roadNameLabelAr(road?.road_name)}
                    </p>
                    <p className="mt-1 font-mono text-xs text-slate-500">{alternative.roadId}</p>
                    <dl className="mt-2 space-y-1 text-sm text-slate-400">
                      <div className="flex justify-between gap-3">
                        <dt>نوع الاتصال</dt>
                        <dd className="text-slate-300">
                          {connectionTypeLabelAr(alternative.connectionType)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt>المسافة في النموذج</dt>
                        <dd className="text-slate-300">{alternative.distanceM} م</dd>
                      </div>
                    </dl>
                    <p className="mt-2 text-xs leading-relaxed text-slate-500">
                      مسار بديل مبدئي للمراجعة — حسب بيانات المجاورة المتاحة فقط.
                    </p>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </SectionCard>
    </div>
  )
}

export function ProjectTrafficImpactView({
  geoProjects,
  geoRoads,
  facilities,
  projectsById,
  uiiByProjectId,
  roadAdjacency,
  roadAdjacencyAvailable,
  trafficByRoadId,
  trafficAvailable,
  selectedProjectId,
  projectDecision,
  onSelectProject,
  onNavigate,
}: ProjectTrafficImpactViewProps) {
  const sortedProjects = useMemo(
    () => sortProjectsByUiiImpact(geoProjects, uiiByProjectId),
    [geoProjects, uiiByProjectId],
  )

  const activeProjectId = selectedProjectId

  const selected = sortedProjects.find((item) => item.projectId === activeProjectId) ?? null
  const roadLookup = useMemo(() => buildRoadLookup(geoRoads), [geoRoads])
  const topImpactCount = sortedProjects.filter((item) => (item.uii?.final_score ?? 0) >= 50).length

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-7xl flex-col gap-4 p-4 md:p-6 lg:flex-row">
      <aside className="w-full shrink-0 lg:w-[360px]">
        <header className="rounded-2xl border border-orange-700/40 bg-gradient-to-l from-orange-950/30 via-slate-900/80 to-slate-900/80 p-5">
          <p className="text-sm font-semibold text-orange-300">الميزة الأساسية #2</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-50">أثر المشروع على المرور</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            تحليل أثر المشروع على المرور — مرتّب حسب UII. للمراجعة وليس محاكاة مرورية
            نهائية.
          </p>
        </header>

        <p className="mt-4 text-sm text-slate-500">
          مشاريع عالية الأثر (UII ≥50):{' '}
          <span className="font-semibold text-orange-200">{topImpactCount}</span>
        </p>

        <ul className="mt-3 max-h-[65vh] space-y-2 overflow-y-auto">
          {sortedProjects.map((item) => {
            const operational = projectsById.get(item.projectId)
            const road = roadLookup.get(item.geo.road_id)
            const isSelected = item.projectId === activeProjectId
            const projectType = item.geo.project_type ?? operational?.project_type

            return (
              <li key={item.projectId}>
                <button
                  type="button"
                  onClick={() => onSelectProject(item.projectId)}
                  className={`w-full rounded-xl border p-3 text-right transition ${
                    isSelected
                      ? 'border-orange-500/50 bg-orange-950/25 ring-1 ring-orange-500/30'
                      : 'border-slate-800 bg-slate-900/50 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-100">
                        {projectTypeLabelAr(projectType)}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-slate-500">{item.projectId}</p>
                    </div>
                    {item.uii ? (
                      <span
                        className="shrink-0 rounded-md px-2 py-1 text-xs font-bold text-white"
                        style={uiiBandBadgeStyle(item.uii.band)}
                      >
                        {item.uii.final_score}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500">{unavailableLabel()}</span>
                    )}
                  </div>
                  <dl className="mt-2 space-y-1 text-xs text-slate-400">
                    <div className="flex justify-between gap-2">
                      <dt>الجهة</dt>
                      <dd className="text-slate-300">
                        {agencyLabelAr(operational?.agency ?? null, projectType)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>الطريق</dt>
                      <dd className="truncate text-slate-300">
                        {roadNameLabelAr(road?.road_name)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>الحالة</dt>
                      <dd>{projectStatusLabelAr(item.geo.status ?? operational?.status)}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>الأولوية</dt>
                      <dd>{projectPriorityLabelAr(item.geo.priority ?? operational?.priority)}</dd>
                    </div>
                    {item.uii ? (
                      <div className="flex justify-between gap-2">
                        <dt>تصنيف UII</dt>
                        <dd className="font-medium text-orange-200">
                          {uiiBandLabelAr(item.uii.band)}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                </button>
              </li>
            )
          })}
        </ul>
      </aside>

      <div className="min-w-0 flex-1 overflow-y-auto pb-8">
        {selected ? (
          <ProjectImpactDetail
            geo={selected.geo}
            operational={projectsById.get(selected.projectId)}
            uii={selected.uii}
            geoRoads={geoRoads}
            facilities={facilities}
            roadAdjacency={roadAdjacency}
            roadAdjacencyAvailable={roadAdjacencyAvailable}
            trafficByRoadId={trafficByRoadId}
            trafficAvailable={trafficAvailable}
            projectDecision={projectDecision}
          />
        ) : (
          <p className="text-slate-500">
            {sortedProjects.length > 0
              ? 'اختر مشروعًا لعرض أثره المروري.'
              : 'لا توجد مشاريع متاحة.'}
          </p>
        )}

        {selected ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('roadFile')}
              className="rounded-lg border border-slate-700 bg-slate-800/70 px-4 py-2 text-sm text-slate-300 hover:border-sky-600/50"
            >
              عرض ملف الطريق المرتبط
            </button>
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="rounded-lg border border-slate-700 bg-slate-800/70 px-4 py-2 text-sm text-slate-300 hover:border-sky-600/50"
            >
              الخريطة المكانية
            </button>
          </div>
        ) : null}

        <p className="mt-6 rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-3 text-xs leading-relaxed text-slate-500">
          {PROTOTYPE_DISCLAIMER_AR} · UII تقدير مؤشر وليس محاكاة مرورية كاملة — نوافذ
          التنفيذ والمسارات البديلة مقترحات مبدئية للمراجعة فقط.
        </p>
      </div>
    </div>
  )
}
