import { useMemo, useRef, type ReactNode } from 'react'

import { RoadTimeline } from '../road/RoadTimeline'
import {
  PROTOTYPE_DISCLAIMER_AR,
  agencyLabelAr,
  complaintCategoryLabelAr,
  complaintSeverityLabelAr,
  complaintStatusLabelAr,
  districtLabelAr,
  facilityNameLabelAr,
  FACILITY_PROTOTYPE_CLASSIFICATION_AR,
  formatModelReferenceDateAr,
  formatProjectDateRange,
  isVerifiedRealRoadName,
  projectPriorityLabelAr,
  projectStatusLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
  roadTypeLabelAr,
  surfaceAgeRegisteredLabelAr,
  unavailableLabel,
  uriBandLabelAr,
} from '../../lib/displayLabels'
import { sortRoadsByUriWeakness } from '../../lib/roadFileUtils'
import { uriBandBadgeStyle } from '../../lib/mapStyles'
import type {
  ComplaintResponse,
  FacilityGeoResponse,
  ProjectGeoResponse,
  ProjectResponse,
  RoadGeoResponse,
  RoadResponse,
  URIResult,
} from '../../types/api'
import type { ProductStep } from '../../lib/productSteps'

interface RoadFileViewProps {
  roads: RoadGeoResponse[]
  projects: ProjectGeoResponse[]
  facilities: FacilityGeoResponse[]
  uriByRoadId: Map<string, URIResult>
  projectsById: Map<string, ProjectResponse>
  complaintsByRoadId: Map<string, ComplaintResponse[]>
  complaintsAvailable: boolean
  roadsById: Map<string, RoadResponse>
  selectedRoadId: string | null
  onSelectRoad: (roadId: string) => void
  onNavigate: (step: ProductStep) => void
}

function SectionCard({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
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

function PlaceholderActionButton({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-secondary)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-dark)]"
    >
      {label}
    </button>
  )
}

function RoadFileDetail({
  road,
  uri,
  roadOperational,
  roadProjects,
  roadFacilities,
  complaints,
  complaintsAvailable,
  projectsById,
  onNavigate,
}: {
  road: RoadGeoResponse
  uri: URIResult | undefined
  roadOperational: RoadResponse | undefined
  roadProjects: ProjectGeoResponse[]
  roadFacilities: FacilityGeoResponse[]
  complaints: ComplaintResponse[]
  complaintsAvailable: boolean
  projectsById: Map<string, ProjectResponse>
  onNavigate: (step: ProductStep) => void
}) {
  const timelineRef = useRef<HTMLElement>(null)
  const agencies = useMemo(() => {
    const names = new Set<string>()
    for (const project of roadProjects) {
      const operational = projectsById.get(project.project_id)
      names.add(agencyLabelAr(operational?.agency ?? null))
    }
    return [...names].filter((name) => name !== unavailableLabel())
  }, [roadProjects, projectsById])

  const topComplaints = complaints.slice(0, 5)

  const scrollToTimeline = () => {
    timelineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">{roadNameLabelAr(road.road_name)}</h1>
        <p className="mt-1 font-mono text-sm text-[var(--text-muted)]">{road.road_id}</p>
      </div>

      <SectionCard title="أ. هوية الطريق">
        <dl>
          <InfoRow label="اسم الطريق" value={roadNameLabelAr(road.road_name)} />
          <InfoRow label="رقم الطريق" value={road.road_id} />
          <InfoRow label="الحي" value={districtLabelAr(road.district)} />
          <InfoRow label="نوع الطريق" value={roadTypeLabelAr(road.road_type)} />
          {isVerifiedRealRoadName(road.road_name) ? (
            <InfoRow label="الاسم في البيانات" value={road.road_name} />
          ) : null}
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">{PROTOTYPE_DISCLAIMER_AR}</p>
      </SectionCard>

      <SectionCard title="ب. حالة الطريق">
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-content)] p-4">
          <p className="text-sm text-[var(--text-muted)]">موثوقية الطريق (مؤشر نموذجي)</p>
          <p className="mt-1 text-4xl font-bold tabular-nums text-[var(--text-primary)]">
            {uri ? `${uri.final_score} من 100` : unavailableLabel()}
          </p>
          {uri ? (
            <>
              <span
                className="mt-2 inline-block rounded-md px-3 py-1 text-sm font-semibold text-white"
                style={uriBandBadgeStyle(uri.band)}
              >
                {uriBandLabelAr(uri.band)}
              </span>
              <p className="mt-2 text-xs text-[var(--text-muted)]">المعرّف الفني: URI</p>
            </>
          ) : null}
        </div>
        {roadOperational ? (
          <dl className="mt-4">
            <InfoRow
              label="آخر صيانة"
              value={formatModelReferenceDateAr(roadOperational.last_maintenance)}
            />
            <InfoRow
              label="عمر سطح الطريق منذ آخر صيانة"
              value={surfaceAgeRegisteredLabelAr(roadOperational.surface_age_years)}
            />
          </dl>
        ) : null}
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          مؤشر URI يقيس موثوقية الطريق اعتمادًا على بيانات الصيانة والبلاغات والمرور
          والمرافق.
        </p>
      </SectionCard>

      <section
        ref={timelineRef}
        className="rounded-xl border border-[var(--brand-primary)] bg-[var(--brand-soft)] p-4"
      >
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          سجل حالة الطريق والأعمال المرتبطة
        </h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          أحداث مبنية على بيانات الصيانة والبلاغات والمشاريع المتوفرة في النموذج فقط. الأحداث
          المخططة بعد تاريخ مرجع بيانات النموذج (15 يونيو 2025) موسومة صراحةً.
        </p>
        <div className="mt-4">
          <RoadTimeline
            roadId={road.road_id}
            roadOperational={roadOperational}
            roadProjects={roadProjects}
            projectsById={projectsById}
            complaints={complaintsAvailable ? complaints : []}
          />
        </div>
      </section>

      <SectionCard title="ج. المشاريع المرتبطة">
        {roadProjects.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">لا توجد مشاريع مرتبطة بهذا الطريق.</p>
        ) : (
          <ul className="space-y-3">
            {roadProjects.map((project) => {
              const operational = projectsById.get(project.project_id)
              return (
                <li
                  key={project.project_id}
                  className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-content)] p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <span className="font-mono text-xs text-[var(--text-muted)]">{project.project_id}</span>
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {projectTypeLabelAr(project.project_type ?? operational?.project_type)}
                    </span>
                  </div>
                  <dl className="mt-2 space-y-1 text-sm text-[var(--text-secondary)]">
                    <InfoRow
                      label="الجهة"
                      value={agencyLabelAr(operational?.agency ?? null)}
                    />
                    <InfoRow
                      label="الحالة"
                      value={projectStatusLabelAr(project.status ?? operational?.status)}
                    />
                    <InfoRow
                      label="الأولوية"
                      value={projectPriorityLabelAr(project.priority ?? operational?.priority)}
                    />
                    <InfoRow
                      label="الفترة المخططة"
                      value={formatProjectDateRange(
                        operational?.planned_start,
                        operational?.planned_end,
                      )}
                    />
                  </dl>
                </li>
              )
            })}
          </ul>
        )}
      </SectionCard>

      <SectionCard title="د. المرافق القريبة">
        {roadFacilities.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">لا توجد مرافق مرتبطة بهذا الطريق في النموذج.</p>
        ) : (
          <ul className="space-y-2">
            {roadFacilities.map((facility) => (
              <li
                key={facility.facility_id}
                className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-content)] px-3 py-2.5"
              >
                <p className="font-medium text-[var(--text-primary)]">
                  {facilityNameLabelAr(facility.facility_type)}
                </p>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {FACILITY_PROTOTYPE_CLASSIFICATION_AR} · {facility.road_id}
                </p>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard title="هـ. البلاغات المرتبطة">
        {!complaintsAvailable ? (
          <p className="text-sm text-[var(--text-muted)]">
            بيانات البلاغات غير متوفرة في واجهة النموذج الحالي.
          </p>
        ) : complaints.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">لا توجد بلاغات مسجّلة لهذا الطريق.</p>
        ) : (
          <>
            <p className="text-sm text-[var(--text-secondary)]">
              إجمالي البلاغات: <span className="font-semibold text-[var(--text-primary)]">{complaints.length}</span>
            </p>
            <ul className="mt-3 space-y-2">
              {topComplaints.map((complaint) => (
                <li
                  key={complaint.complaint_id}
                  className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-content)] px-3 py-2.5 text-sm"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="font-mono text-xs text-[var(--text-muted)]">{complaint.complaint_id}</span>
                    <span className="text-[var(--text-secondary)]">{complaint.date}</span>
                  </div>
                  <p className="mt-1 text-[var(--text-primary)]">{complaintCategoryLabelAr(complaint.category)}</p>
                  <p className="mt-0.5 text-[var(--text-secondary)]">
                    الشدة: {complaintSeverityLabelAr(complaint.severity)} · الحالة:{' '}
                    {complaintStatusLabelAr(complaint.status)}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </SectionCard>

      <SectionCard title="و. الجهات المشاركة">
        {agencies.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">لا توجد جهات مشاركة مرتبطة بالمشاريع على هذا الطريق.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {agencies.map((agency) => (
              <span
                key={agency}
                className="rounded-full border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-1.5 text-sm text-[var(--text-primary)]"
              >
                {agency}
              </span>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="ز. عدد الحفريات أو الأعمال السابقة">
        <p className="text-sm text-[var(--text-muted)]">غير متوفر بدقة في النموذج الحالي</p>
      </SectionCard>

      <div className="flex flex-wrap gap-2 pt-2">
        <PlaceholderActionButton label="انتقل إلى الخط الزمني" onClick={scrollToTimeline} />
        <PlaceholderActionButton
          label="تحليل التعارضات"
          onClick={() => onNavigate('conflicts')}
        />
        <PlaceholderActionButton label="عرض على الخريطة" onClick={() => onNavigate('map')} />
      </div>
    </div>
  )
}

export function RoadFileView({
  roads,
  projects,
  facilities,
  uriByRoadId,
  projectsById,
  complaintsByRoadId,
  complaintsAvailable,
  roadsById,
  selectedRoadId,
  onSelectRoad,
  onNavigate,
}: RoadFileViewProps) {
  const sortedRoads = useMemo(
    () => sortRoadsByUriWeakness(roads, uriByRoadId),
    [roads, uriByRoadId],
  )

  const activeRoadId = selectedRoadId

  const selectedRoad = sortedRoads.find((road) => road.road_id === activeRoadId) ?? null

  const roadProjects = useMemo(
    () =>
      selectedRoad
        ? projects.filter((project) => project.road_id === selectedRoad.road_id)
        : [],
    [projects, selectedRoad],
  )

  const roadFacilities = useMemo(
    () =>
      selectedRoad
        ? facilities.filter((facility) => facility.road_id === selectedRoad.road_id)
        : [],
    [facilities, selectedRoad],
  )

  const roadComplaints = selectedRoad
    ? (complaintsByRoadId.get(selectedRoad.road_id) ?? [])
    : []

  return (
    <div className="mx-auto flex h-full min-h-[calc(100vh-8rem)] max-w-7xl flex-col gap-4 p-4 md:p-6 lg:flex-row">
      <aside className="w-full shrink-0 lg:w-[340px]">
        <h1 className="text-xl font-bold text-[var(--text-primary)]">ملف الشارع</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">اختر طريقًا لعرض ملفه التشغيلي</p>
        <ul className="mt-4 max-h-[70vh] space-y-2 overflow-y-auto">
          {sortedRoads.map((road) => {
            const uri = uriByRoadId.get(road.road_id)
            const selected = road.road_id === activeRoadId
            return (
              <li key={road.road_id}>
                <button
                  type="button"
                  onClick={() => onSelectRoad(road.road_id)}
                  className={`w-full rounded-xl border p-3 text-right transition ${
                    selected
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-soft)] ring-1 ring-[var(--border-focus)]'
                      : 'border-[var(--border-default)] bg-[var(--surface-primary)] hover:border-[var(--border-default)]'
                  }`}
                >
                  <p className="font-semibold text-[var(--text-primary)]">
                    {roadNameLabelAr(road.road_name)}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">{road.road_id}</p>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
                    <span>{districtLabelAr(road.district)}</span>
                    <span>{roadTypeLabelAr(road.road_type)}</span>
                  </div>
                  {uri ? (
                    <span
                      className="mt-2 inline-block rounded-md px-2 py-0.5 text-xs font-semibold text-white"
                      style={uriBandBadgeStyle(uri.band)}
                    >
                      URI {uri.final_score} · {uriBandLabelAr(uri.band)}
                    </span>
                  ) : (
                    <span className="mt-2 inline-block text-xs text-[var(--text-muted)]">
                      {unavailableLabel()}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </aside>

      <div className="min-w-0 flex-1 overflow-y-auto pb-8">
        {selectedRoad ? (
          <RoadFileDetail
            road={selectedRoad}
            uri={uriByRoadId.get(selectedRoad.road_id)}
            roadOperational={roadsById.get(selectedRoad.road_id)}
            roadProjects={roadProjects}
            roadFacilities={roadFacilities}
            complaints={roadComplaints}
            complaintsAvailable={complaintsAvailable}
            projectsById={projectsById}
            onNavigate={onNavigate}
          />
        ) : (
          <p className="text-[var(--text-muted)]">
            {sortedRoads.length > 0
              ? 'اختر طريقًا لعرض ملفه التشغيلي.'
              : 'لا توجد طرق متاحة.'}
          </p>
        )}
      </div>
    </div>
  )
}
