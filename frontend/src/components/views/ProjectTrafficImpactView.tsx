import { useMemo, type ReactNode } from 'react'

import {
  decisionExplanationAr,
  decisionFlagLabelAr,
  municipalRecommendation,
  trafficReviewSectionTitle,
} from '../../lib/decisionLabels'
import {
  agencyLabelAr,
  facilityNameLabelAr,
  FACILITY_PROTOTYPE_CLASSIFICATION_AR,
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
  buildNearbyNetworkRoads,
  buildTrafficPressureSummary,
  NEARBY_NETWORK_ROADS_CAVEAT_AR,
  NEARBY_NETWORK_ROADS_TITLE_AR,
  NO_RELIABLE_TIMING_SUGGESTION_AR,
  TRAFFIC_EVIDENCE_CAVEAT_AR,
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
    <section className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-4">
      <h2 className="text-base font-semibold text-[var(--text-primary)]">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function InfoRow({ label, value }: { label: string; value: string | number | null | undefined }) {
  if (value === null || value === undefined || value === '') return null
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[var(--border-default)] py-2.5 last:border-0">
      <dt className="text-sm text-[var(--text-muted)]">{label}</dt>
      <dd className="text-left text-sm font-medium text-[var(--text-primary)]">{value}</dd>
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

  const trafficPressure = useMemo(
    () =>
      trafficAvailable
        ? buildTrafficPressureSummary(geo.road_id, trafficByRoadId)
        : { sampleCount: 0, highestPressure: null, lowestPressure: null },
    [trafficAvailable, geo.road_id, trafficByRoadId],
  )

  const nearbyNetworkRoads = useMemo(
    () =>
      roadAdjacencyAvailable
        ? buildNearbyNetworkRoads(geo.road_id, roadAdjacency)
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
        <h2 className="text-2xl font-bold text-[var(--text-primary)]">{projectTypeLabelAr(projectType)}</h2>
        <p className="mt-1 font-mono text-sm text-[var(--text-muted)]">{geo.project_id}</p>
      </div>

      <SectionCard title="أ. ملخص المشروع">
        <dl>
          <InfoRow label="رقم المشروع" value={geo.project_id} />
          <InfoRow label="نوع المشروع" value={projectTypeLabelAr(projectType)} />
          <InfoRow
            label="الجهة"
            value={agencyLabelAr(operational?.agency ?? null)}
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

      <SectionCard title="ب. أثر المشروع في النطاق البلدي">
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-content)] p-4">
          <p className="text-sm text-[var(--text-muted)]">مستوى أثر المشروع في النطاق البلدي</p>
          <p className="mt-1 text-4xl font-bold tabular-nums text-[var(--text-primary)]">
            {uii ? `${uii.final_score} من 100` : unavailableLabel()}
          </p>
          {uii ? (
            <>
              <span
                className="mt-2 inline-block rounded-md px-3 py-1 text-sm font-semibold text-white"
                style={uiiBandBadgeStyle(uii.band)}
              >
                {uiiBandLabelAr(uii.band)}
              </span>
              <p className="mt-2 text-xs text-[var(--text-muted)]">المعرّف الفني: UII</p>
            </>
          ) : null}
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          يقدّر هذا المؤشر أثر المشروع في النطاق البلدي اعتمادًا على أهمية الطريق والحركة
          المرورية والمرافق القريبة والبلاغات ومدة التنفيذ ونوع المشروع وتركّز الأعمال في النطاق
          نفسه — وليس على المرور فقط.
        </p>
      </SectionCard>

      <SectionCard title="ج. الطرق والمرافق المتأثرة">
        {impactedRoads.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">لا توجد طرق مرتبطة متاحة في النموذج.</p>
        ) : (
          <ul className="space-y-2">
            {impactedRoads.map((item) => {
              const road = roadLookup.get(item.roadId)
              return (
                <li
                  key={`${item.roadId}-${item.role}`}
                  className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-content)] px-3 py-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-[var(--text-primary)]">
                      {roadNameLabelAr(road?.road_name)}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">{roadRoleLabelAr(item.role)}</span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">{item.roadId}</p>
                </li>
              )
            })}
          </ul>
        )}

        <div className="mt-4">
          <p className="text-sm font-medium text-[var(--text-secondary)]">المرافق على الطرق المتأثرة</p>
          {roadFacilities.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--text-muted)]">لا توجد مرافق مسجّلة على هذه الطرق.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {roadFacilities.map((facility) => (
                <li
                  key={facility.facility_id}
                  className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-content)] px-3 py-2.5 text-sm"
                >
                  <p className="font-medium text-[var(--text-primary)]">
                    {facilityNameLabelAr(facility.facility_type)}
                  </p>
                  <p className="mt-1 text-[var(--text-secondary)]">
                    {FACILITY_PROTOTYPE_CLASSIFICATION_AR} · {facility.road_id}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {trafficAvailable ? (
          <div className="mt-4">
            <p className="text-sm font-medium text-[var(--text-secondary)]">قراءات مرورية نموذجية ضمن بيانات العرض</p>
            {roadTraffic.size === 0 ? (
              <p className="mt-2 text-sm text-[var(--text-muted)]">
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
                      className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-content)] px-3 py-2.5 text-sm"
                    >
                      <p className="font-medium text-[var(--text-primary)]">
                        {roadNameLabelAr(road?.road_name)} ({roadId})
                      </p>
                      <p className="mt-1 text-[var(--text-secondary)]">
                        {records.length} قراءات ساعية نموذجية · أعلى حجم مسجّل في النموذج:{' '}
                        {maxVolume} مركبة/ساعة · متوسط سرعة العينات: {avgSpeed.toFixed(1)} كم/س
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        المصدر: بيانات النموذج التجريبي — عينات ساعية، وليست متوسطًا يوميًا.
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
          <p className="text-sm text-[var(--text-secondary)]">جاري تحميل إشارة المراجعة من خدمة القرار...</p>
        ) : error ? (
          <p className="text-sm text-[#a76812]">
            تعذر تحميل إشارة المراجعة: {error}
          </p>
        ) : !decision ? (
          <p className="text-sm text-[var(--text-muted)]">اختر مشروعًا لعرض إشارة المراجعة المرورية.</p>
        ) : (
          <div className="space-y-3">
            <div className="rounded-lg border border-[var(--border-warning)] bg-[var(--surface-warning)] p-4">
              <p className="text-xs font-semibold text-[#a76812]">للمراجعة — ليس قرارًا نهائيًا</p>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">الإشارة الرئيسية</p>
              <span
                className={`mt-2 inline-block rounded-md px-3 py-1.5 text-xs font-semibold ${flagBadgeClass(decision.primary_flag)}`}
              >
                {decisionFlagLabelAr(decision.primary_flag)}
              </span>
              <p className="mt-3 text-sm text-[var(--text-secondary)]">
                {municipalRecommendation(decision.primary_flag)}
              </p>
            </div>

            {(trafficFlags.length > 0 ? trafficFlags : triggeredFlags).map((flag) => (
              <div
                key={flag.flag_type}
                className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-content)] p-3"
              >
                <span
                  className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${flagBadgeClass(flag.flag_type)}`}
                >
                  {decisionFlagLabelAr(flag.flag_type)}
                </span>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {decisionExplanationAr(flag.flag_type, flag.explanation, {
                    uiiScore: uii?.final_score,
                  })}
                </p>
              </div>
            ))}

            {triggeredFlags.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">لا توجد إشارات مراجعة مفعّلة لهذا المشروع.</p>
            ) : null}
          </div>
        )}
      </SectionCard>

      <SectionCard title="هـ. فترات مرورية تستدعي الانتباه">
        {!trafficAvailable ? (
          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            {NO_RELIABLE_TIMING_SUGGESTION_AR}
          </p>
        ) : trafficPressure.sampleCount === 0 ? (
          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            لا توجد سجلات مرور بالساعة للطريق المرتبط ({geo.road_id}) في النموذج
            الحالي. {NO_RELIABLE_TIMING_SUGGESTION_AR}
          </p>
        ) : (
          <>
            <p className="text-sm text-[var(--text-secondary)]">{NO_RELIABLE_TIMING_SUGGESTION_AR}</p>
            <ul className="mt-3 space-y-3">
              {[
                trafficPressure.highestPressure
                  ? { sample: trafficPressure.highestPressure, labelAr: 'أعلى ضغط مروري ضمن قراءات النموذج' }
                  : null,
                trafficPressure.lowestPressure
                  ? { sample: trafficPressure.lowestPressure, labelAr: 'أقل ضغط مروري ضمن قراءات النموذج' }
                  : null,
              ]
                .filter((item): item is { sample: NonNullable<typeof trafficPressure.highestPressure>; labelAr: string } => item !== null)
                .map((item) => (
                  <li
                    key={item.labelAr}
                    className="rounded-lg border border-[var(--border-warning)] bg-[var(--surface-warning)] p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-[#a76812]">
                        {item.labelAr}: الساعة {item.sample.hourLabelAr}
                      </p>
                      <span className="rounded-md border border-[var(--border-default)] bg-[var(--surface-primary)] px-2 py-0.5 text-xs text-[var(--text-secondary)]">
                        {trafficConditionLabelAr(item.sample.congestionLevel)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[var(--text-secondary)]">
                      حجم مروري: {item.sample.trafficVolume} مركبة/ساعة · سرعة متوسطة:{' '}
                      {item.sample.averageSpeed.toFixed(1)} كم/س
                    </p>
                  </li>
                ))}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
              {TRAFFIC_EVIDENCE_CAVEAT_AR}
            </p>
          </>
        )}
      </SectionCard>

      <SectionCard title={`و. ${NEARBY_NETWORK_ROADS_TITLE_AR}`}>
        {!roadAdjacencyAvailable ? (
          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            عرض الطرق المتصلة يتطلب بيانات شبكة طرق تفصيلية.
          </p>
        ) : nearbyNetworkRoads.length === 0 ? (
          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            لا توجد طرق متصلة/مجاورة مسجّلة للطريق المرتبط ({geo.road_id}) في
            النموذج.
          </p>
        ) : (
          <>
            <p className="text-sm text-[var(--text-secondary)]">{NEARBY_NETWORK_ROADS_CAVEAT_AR}</p>
            <ul className="mt-3 space-y-3">
              {nearbyNetworkRoads.map((nearby) => {
                const road = roadLookup.get(nearby.roadId)
                return (
                  <li
                    key={nearby.roadId}
                    className="rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-soft)] p-3"
                  >
                    <p className="font-semibold text-[var(--brand-dark)]">
                      {roadNameLabelAr(road?.road_name)}
                    </p>
                    <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">{nearby.roadId}</p>
                    <dl className="mt-2 space-y-1 text-sm text-[var(--text-secondary)]">
                      <div className="flex justify-between gap-3">
                        <dt>المسافة في النموذج</dt>
                        <dd className="text-[var(--text-secondary)]">{nearby.distanceM} م</dd>
                      </div>
                    </dl>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                      {NEARBY_NETWORK_ROADS_CAVEAT_AR}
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
        <header className="rounded-2xl border border-[var(--border-warning)] bg-gradient-to-l from-[#a76812] via-[var(--border-default)] to-[var(--border-default)] p-5">
          <p className="text-sm font-semibold text-[#a76812]">الميزة الأساسية #2</p>
          <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">أثر المشروع في النطاق البلدي</h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            تحليل أثر المشروع في النطاق البلدي — مرتّب حسب مؤشر أثر المشروع. للمراجعة وليس
            محاكاة مرورية نهائية.
          </p>
        </header>

        <p className="mt-4 text-sm text-[var(--text-muted)]">
          مشاريع تستدعي مراجعة موسعة (50 فأكثر):{' '}
          <span className="font-semibold text-[#a76812]">{topImpactCount}</span>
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
                      ? 'border-[var(--border-warning)] bg-[var(--surface-warning)] ring-1 ring-[var(--border-warning)]'
                      : 'border-[var(--border-default)] bg-[var(--surface-primary)] hover:border-[var(--border-default)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {projectTypeLabelAr(projectType)}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">{item.projectId}</p>
                    </div>
                    {item.uii ? (
                      <span
                        className="shrink-0 rounded-md px-2 py-1 text-xs font-bold text-white"
                        style={uiiBandBadgeStyle(item.uii.band)}
                      >
                        {item.uii.final_score}
                      </span>
                    ) : (
                      <span className="text-xs text-[var(--text-muted)]">{unavailableLabel()}</span>
                    )}
                  </div>
                  <dl className="mt-2 space-y-1 text-xs text-[var(--text-secondary)]">
                    <div className="flex justify-between gap-2">
                      <dt>الجهة</dt>
                      <dd className="text-[var(--text-secondary)]">
                        {agencyLabelAr(operational?.agency ?? null)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>الطريق</dt>
                      <dd className="truncate text-[var(--text-secondary)]">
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
                        <dt>تصنيف الأثر</dt>
                        <dd className="font-medium text-[#a76812]">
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
          <p className="text-[var(--text-muted)]">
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
              className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-secondary)] px-4 py-2 text-sm text-[var(--text-secondary)] hover:border-[var(--brand-primary)]"
            >
              عرض ملف الطريق المرتبط
            </button>
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-secondary)] px-4 py-2 text-sm text-[var(--text-secondary)] hover:border-[var(--brand-primary)]"
            >
              الخريطة المكانية
            </button>
          </div>
        ) : null}

        <p className="mt-6 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-4 py-3 text-xs leading-relaxed text-[var(--text-muted)]">
          {PROTOTYPE_DISCLAIMER_AR} · UII تقدير مؤشر ضمن النموذج وليس محاكاة مرورية كاملة —
          الفترات المرورية وطرق الشبكة القريبة أدلة مساندة للمراجعة فقط، وليست جدولة تنفيذ
          أو مسارات تحويل معتمدة.
        </p>
      </div>
    </div>
  )
}
