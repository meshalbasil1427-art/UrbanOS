import {
  agencyLabelAr,
  complaintCategoryLabelAr,
  complaintSeverityLabelAr,
  complaintStatusLabelAr,
  formatModelReferenceDateAr,
  formatProjectDateRange,
  projectStatusLabelAr,
  projectTypeLabelAr,
  surfaceAgeRegisteredLabelAr,
  unavailableLabel,
} from './displayLabels'
import type {
  ComplaintResponse,
  ProjectGeoResponse,
  ProjectResponse,
  RoadResponse,
} from '../types/api'

export type RoadTimelineEventType =
  | 'maintenance'
  | 'complaint'
  | 'project_completed'
  | 'project_in_progress'
  | 'project_planned'
  | 'incomplete_data'

export interface RoadTimelineEvent {
  id: string
  type: RoadTimelineEventType
  typeLabelAr: string
  titleAr: string
  sortDate: string | null
  dateLabel: string
  agency?: string
  status?: string
  explanation: string
  isFuturePlanned: boolean
}

const MODEL_REFERENCE_DATE = '2025-06-15'

export const FUTURE_PLANNED_BADGE_AR = 'مخطط بعد تاريخ المرجع'

const EVENT_TYPE_LABEL_AR: Record<RoadTimelineEventType, string> = {
  maintenance: 'صيانة / سفلتة سابقة',
  complaint: 'بلاغ مرتبط بالطريق',
  project_completed: 'مشروع مكتمل',
  project_in_progress: 'مشروع قيد التنفيذ',
  project_planned: 'مشروع مخطط',
  incomplete_data: 'بيانات غير مكتملة',
}

function hasText(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function projectEventType(status: string | null | undefined): RoadTimelineEventType | null {
  if (!hasText(status)) return null
  switch (status) {
    case 'completed':
      return 'project_completed'
    case 'in_progress':
      return 'project_in_progress'
    case 'planned':
      return 'project_planned'
    default:
      return null
  }
}

function isFuturePlanned(sortDate: string | null): boolean {
  return sortDate !== null && sortDate > MODEL_REFERENCE_DATE
}

function projectSortDate(
  start: string | null | undefined,
  end: string | null | undefined,
): string | null {
  if (hasText(start)) return start
  if (hasText(end)) return end
  return null
}

export function buildRoadTimelineEvents(input: {
  roadId: string
  roadOperational: RoadResponse | undefined
  roadProjects: ProjectGeoResponse[]
  projectsById: Map<string, ProjectResponse>
  complaints: ComplaintResponse[]
}): { dated: RoadTimelineEvent[]; undated: RoadTimelineEvent[] } {
  const dated: RoadTimelineEvent[] = []
  const undated: RoadTimelineEvent[] = []

  const { roadOperational, roadProjects, projectsById, complaints } = input

  if (roadOperational) {
    const maintenanceDate = roadOperational.last_maintenance
    const surfaceAge = roadOperational.surface_age_years

    if (hasText(maintenanceDate)) {
      dated.push({
        id: `maintenance-${input.roadId}`,
        type: 'maintenance',
        typeLabelAr: EVENT_TYPE_LABEL_AR.maintenance,
        titleAr: 'آخر صيانة مسجّلة للطريق',
        sortDate: maintenanceDate,
        dateLabel: formatModelReferenceDateAr(maintenanceDate),
        explanation: 'تاريخ آخر صيانة أو سفلتة مسجّل في بيانات الطريق.',
        isFuturePlanned: false,
      })
    }

    if (typeof surfaceAge === 'number' && Number.isFinite(surfaceAge)) {
      undated.push({
        id: `surface-age-${input.roadId}`,
        type: 'incomplete_data',
        typeLabelAr: EVENT_TYPE_LABEL_AR.incomplete_data,
        titleAr: 'عمر سطح الطريق منذ آخر صيانة',
        sortDate: null,
        dateLabel: '—',
        explanation: `${surfaceAgeRegisteredLabelAr(surfaceAge)} — محسوب من تاريخ آخر صيانة مسجّل مقارنةً بتاريخ مرجع بيانات النموذج.`,
        isFuturePlanned: false,
      })
    }
  }

  for (const complaint of complaints) {
    const categoryLabel = complaintCategoryLabelAr(complaint.category)
    const severityLabel = complaintSeverityLabelAr(complaint.severity)
    const statusLabel = complaintStatusLabelAr(complaint.status)

    if (hasText(complaint.date)) {
      dated.push({
        id: `complaint-${complaint.complaint_id}`,
        type: 'complaint',
        typeLabelAr: EVENT_TYPE_LABEL_AR.complaint,
        titleAr: `بلاغ: ${categoryLabel}`,
        sortDate: complaint.date,
        dateLabel: formatModelReferenceDateAr(complaint.date),
        status: statusLabel,
        explanation: `الشدة: ${severityLabel} · معرّف البلاغ: ${complaint.complaint_id}`,
        isFuturePlanned: isFuturePlanned(complaint.date),
      })
    } else {
      undated.push({
        id: `complaint-${complaint.complaint_id}`,
        type: 'incomplete_data',
        typeLabelAr: EVENT_TYPE_LABEL_AR.incomplete_data,
        titleAr: `بلاغ: ${categoryLabel}`,
        sortDate: null,
        dateLabel: '—',
        status: statusLabel,
        explanation: 'بلاغ مرتبط بالطريق بدون تاريخ مسجّل في النموذج.',
        isFuturePlanned: false,
      })
    }
  }

  for (const project of roadProjects) {
    const operational = projectsById.get(project.project_id)
    const status = project.status ?? operational?.status
    const projectType = project.project_type ?? operational?.project_type
    const agency = agencyLabelAr(operational?.agency ?? null)
    const title = projectTypeLabelAr(projectType)
    const plannedStart = operational?.planned_start
    const plannedEnd = operational?.planned_end
    const sortDate = projectSortDate(plannedStart, plannedEnd)
    const dateLabel = formatProjectDateRange(plannedStart, plannedEnd)
    const eventType = projectEventType(status)

    if (eventType && sortDate) {
      dated.push({
        id: `project-${project.project_id}`,
        type: eventType,
        typeLabelAr: EVENT_TYPE_LABEL_AR[eventType],
        titleAr: title,
        sortDate,
        dateLabel,
        agency,
        status: projectStatusLabelAr(status),
        explanation: `مشروع ${project.project_id} على هذا الطريق.`,
        isFuturePlanned: eventType === 'project_planned' && isFuturePlanned(sortDate),
      })
      continue
    }

    if (eventType) {
      undated.push({
        id: `project-${project.project_id}`,
        type: eventType,
        typeLabelAr: EVENT_TYPE_LABEL_AR[eventType],
        titleAr: title,
        sortDate: null,
        dateLabel: '—',
        agency,
        status: projectStatusLabelAr(status),
        explanation: 'مشروع مرتبط بالطريق بدون تواريخ مخططة مسجّلة في النموذج.',
        isFuturePlanned: false,
      })
      continue
    }

    undated.push({
      id: `project-${project.project_id}`,
      type: 'incomplete_data',
      typeLabelAr: EVENT_TYPE_LABEL_AR.incomplete_data,
      titleAr: title,
      sortDate: null,
      dateLabel: dateLabel === unavailableLabel() ? '—' : dateLabel,
      agency,
      status: status ? projectStatusLabelAr(status) : '—',
      explanation: sortDate
        ? 'مشروع مرتبط بالطريق بحالة غير معروفة في النموذج.'
        : 'مشروع مرتبط بالطريق بدون حالة أو تواريخ كافية في النموذج.',
      isFuturePlanned: false,
    })
  }

  dated.sort((a, b) => {
    if (!a.sortDate || !b.sortDate) return 0
    return a.sortDate.localeCompare(b.sortDate)
  })

  return { dated, undated }
}

export function timelineEventAccent(type: RoadTimelineEventType): string {
  switch (type) {
    case 'maintenance':
      return 'border-[#c9d9d3] bg-[var(--surface-success)]'
    case 'complaint':
      return 'border-[var(--border-warning)] bg-[var(--surface-warning)]'
    case 'project_completed':
      return 'border-[var(--border-default)] bg-[var(--surface-primary)]'
    case 'project_in_progress':
      return 'border-[var(--brand-primary)] bg-[var(--brand-soft)]'
    case 'project_planned':
      return 'border-[color-mix(in srgb, var(--status-relation) 40%, transparent)] bg-[color-mix(in srgb, var(--status-relation) 12%, var(--surface-primary))]'
    case 'incomplete_data':
      return 'border-[var(--border-default)] bg-[var(--bg-content)]'
    default:
      return 'border-[var(--border-default)] bg-[var(--surface-primary)]'
  }
}
