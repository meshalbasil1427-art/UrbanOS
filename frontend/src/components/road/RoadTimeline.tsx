import { useMemo } from 'react'

import {
  buildRoadTimelineEvents,
  FUTURE_PLANNED_BADGE_AR,
  timelineEventAccent,
} from '../../lib/roadTimelineUtils'
import type {
  ComplaintResponse,
  ProjectGeoResponse,
  ProjectResponse,
  RoadResponse,
} from '../../types/api'

interface RoadTimelineProps {
  roadId: string
  roadOperational: RoadResponse | undefined
  roadProjects: ProjectGeoResponse[]
  projectsById: Map<string, ProjectResponse>
  complaints: ComplaintResponse[]
}

function TimelineEventCard({
  dateLabel,
  typeLabelAr,
  titleAr,
  agency,
  status,
  explanation,
  accentClass,
  isFuturePlanned,
}: {
  dateLabel: string
  typeLabelAr: string
  titleAr: string
  agency?: string
  status?: string
  explanation: string
  accentClass: string
  isFuturePlanned: boolean
}) {
  return (
    <li className={`rounded-lg border p-3 ${accentClass}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{typeLabelAr}</span>
        <span className="text-xs text-[var(--text-muted)]">{dateLabel}</span>
      </div>
      {isFuturePlanned ? (
        <span className="mt-1.5 inline-block rounded-md border border-[var(--border-warning)] bg-[var(--surface-warning)] px-2 py-0.5 text-[11px] font-semibold text-[#a76812]">
          {FUTURE_PLANNED_BADGE_AR}
        </span>
      ) : null}
      <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">{titleAr}</p>
      {(agency || status) && (
        <dl className="mt-2 space-y-1 text-xs text-[var(--text-secondary)]">
          {agency ? (
            <div className="flex justify-between gap-3">
              <dt>الجهة</dt>
              <dd className="text-[var(--text-secondary)]">{agency}</dd>
            </div>
          ) : null}
          {status ? (
            <div className="flex justify-between gap-3">
              <dt>الحالة</dt>
              <dd className="text-[var(--text-secondary)]">{status}</dd>
            </div>
          ) : null}
        </dl>
      )}
      <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">{explanation}</p>
    </li>
  )
}

export function RoadTimeline({
  roadId,
  roadOperational,
  roadProjects,
  projectsById,
  complaints,
}: RoadTimelineProps) {
  const { dated, undated } = useMemo(
    () =>
      buildRoadTimelineEvents({
        roadId,
        roadOperational,
        roadProjects,
        projectsById,
        complaints,
      }),
    [roadId, roadOperational, roadProjects, projectsById, complaints],
  )

  const hasEvents = dated.length > 0 || undated.length > 0

  if (!hasEvents) {
    return (
      <p className="text-sm text-[var(--text-muted)]">
        لا توجد بيانات زمنية كافية لهذا الطريق في النموذج الحالي.
      </p>
    )
  }

  return (
    <div className="space-y-5">
      {dated.length > 0 ? (
        <div>
          <h3 className="mb-3 text-sm font-medium text-[var(--text-secondary)]">الأحداث المؤرّخة</h3>
          <ol className="relative space-y-3 border-r-2 border-[var(--border-default)] pr-4">
            {dated.map((event) => (
              <TimelineEventCard
                key={event.id}
                dateLabel={event.dateLabel}
                typeLabelAr={event.typeLabelAr}
                titleAr={event.titleAr}
                agency={event.agency}
                status={event.status}
                explanation={event.explanation}
                accentClass={timelineEventAccent(event.type)}
                isFuturePlanned={event.isFuturePlanned}
              />
            ))}
          </ol>
        </div>
      ) : null}

      {undated.length > 0 ? (
        <div>
          <h3 className="mb-3 text-sm font-medium text-[var(--text-secondary)]">تواريخ غير مكتملة</h3>
          <ul className="space-y-3">
            {undated.map((event) => (
              <TimelineEventCard
                key={event.id}
                dateLabel={event.dateLabel}
                typeLabelAr={event.typeLabelAr}
                titleAr={event.titleAr}
                agency={event.agency}
                status={event.status}
                explanation={event.explanation}
                accentClass={timelineEventAccent(event.type)}
                isFuturePlanned={event.isFuturePlanned}
              />
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
