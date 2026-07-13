/**
 * Map-screen municipal Arabic presentation helpers.
 * Display-only — does not change scores, bands, thresholds, or engine logic.
 */

import { projectTypeLabelAr, unavailableLabel } from './displayLabels'

/** Primary metric labels (no acronyms in main UI). */
export const ROAD_RELIABILITY_LABEL_AR = 'موثوقية الطريق'
export const PROJECT_IMPACT_LABEL_AR = 'مستوى أثر المشروع'
export const COORDINATION_CHANCE_LABEL_AR = 'فرصة تنسيق المشاريع'

export const WHY_RECOMMENDATION_TITLE_AR = 'لماذا ظهرت هذه التوصية؟'
export const RECOMMENDATION_REASONS_TITLE_AR = 'أسباب التوصية'
export const PROPOSED_ACTION_TITLE_AR = 'الإجراء المقترح'
export const REQUIRED_ACTION_TITLE_AR = 'الإجراء المطلوب'
export const ROAD_STATUS_TITLE_AR = 'حالة الطريق'
export const PROJECTS_ON_ROAD_TITLE_AR = 'المشاريع القائمة على الطريق'
export const AFFECTED_FACILITIES_TITLE_AR = 'المرافق المتأثرة'
export const COORDINATE_TOGETHER_TITLE_AR = 'مشاريع يمكن تنسيقها معًا'
export const TECHNICAL_DETAILS_TITLE_AR = 'تفاصيل تقنية'
export const METHODOLOGY_INDEX_TITLE_AR = 'المؤشرات التقنية'

export const INDEX_URI_TECHNICAL_AR = 'مؤشر موثوقية الطريق (URI)'
export const INDEX_UII_TECHNICAL_AR = 'مؤشر أثر المشروع (UII)'
export const INDEX_UOI_TECHNICAL_AR = 'مؤشر تداخل المشاريع (UOI)'

/**
 * User-facing road reliability status from the numeric score only.
 * Does not alter backend URI bands or thresholds.
 */
export function roadReliabilityStatusAr(score: number | null | undefined): string {
  if (score == null || !Number.isFinite(score)) return unavailableLabel()
  if (score <= 49) return 'حرجة وتحتاج مراجعة'
  if (score <= 59) return 'تحتاج مراجعة'
  if (score <= 74) return 'حالة مقبولة'
  if (score <= 89) return 'حالة جيدة'
  return 'حالة ممتازة'
}

export function formatRoadReliabilityAr(score: number | null | undefined): string {
  if (score == null || !Number.isFinite(score)) {
    return `${ROAD_RELIABILITY_LABEL_AR}: ${unavailableLabel()}`
  }
  return `${ROAD_RELIABILITY_LABEL_AR}: ${score} من 100`
}

/** Compact one-line status for drawers and Before You Dig. */
export function formatRoadReliabilityCompactAr(
  score: number | null | undefined,
): string {
  if (score == null || !Number.isFinite(score)) {
    return `${unavailableLabel()}`
  }
  return `${score} من 100 — ${roadReliabilityStatusAr(score)}`
}

export function formatRoadReliabilityStatusLineAr(
  score: number | null | undefined,
): string {
  return `الحالة: ${roadReliabilityStatusAr(score)}`
}

export function formatProjectImpactAr(score: number | null | undefined): string {
  if (score == null || !Number.isFinite(score)) {
    return `${PROJECT_IMPACT_LABEL_AR}: ${unavailableLabel()}`
  }
  return `${PROJECT_IMPACT_LABEL_AR}: ${score} من 100`
}

/** User-facing impact level wording from backend UII band only. */
export function projectImpactStatusAr(band: string | null | undefined): string {
  if (!band) return unavailableLabel()
  switch (band) {
    case 'Low':
      return 'منخفض'
    case 'Moderate':
      return 'متوسط'
    case 'High':
      return 'مرتفع'
    case 'Severe':
      return 'مرتفع'
    case 'Critical':
      return 'حرج'
    default:
      return band
  }
}

export function formatProjectImpactStatusLineAr(
  band: string | null | undefined,
): string {
  return `الحالة: ${projectImpactStatusAr(band)}`
}

export const BYD_NEXT_STEP_EXPLAIN_AR =
  'افحص الطريق والمشاريع القائمة عليه قبل إعداد طلب جديد.'

export const BYD_DISABLED_STEP_HINT_AR =
  'سيُفعّل فحص المشروع الافتراضي في المرحلة التالية.'

export const KPI_COORD_INITIAL_LABEL_AR = 'فرص التنسيق'
export const KPI_COORD_INITIAL_HINT_AR = 'تظهر بعد اختيار طريق'
export const KPI_COORD_ROAD_LABEL_AR = 'فرص التنسيق على الطريق'
export const KPI_COORD_PROJECT_LABEL_AR = 'فرص التنسيق للمشروع'

/** User-facing coordination strength from backend UOI band (labels only). */
export function coordinationLevelAr(band: string | null | undefined): string {
  if (!band) return unavailableLabel()
  switch (band) {
    case 'Low':
      return 'منخفضة'
    case 'Moderate':
      return 'متوسطة'
    case 'High':
      return 'عالية'
    case 'Strong':
      return 'مرتفعة'
    case 'Critical':
      return 'مرتفعة جدًا'
    default:
      return band
  }
}

export function formatCoordinationDegreeAr(
  score: number | null | undefined,
  band: string | null | undefined,
): string {
  if (score == null || !Number.isFinite(score)) {
    return `درجة فرصة التنسيق: ${unavailableLabel()}`
  }
  return `درجة فرصة التنسيق: ${score} من 100 — ${coordinationLevelAr(band)}`
}

export function coordinationOpportunityTitleAr(
  nameA: string,
  nameB: string,
): string {
  return `فرصة تنسيق بين ${nameA} و${nameB}`
}

export const COORDINATION_REASON_SHORT_AR =
  'المشروعان على الطريق نفسه ويمكن مراجعتهما ضمن نافذة تنفيذ مشتركة.'

export function projectDisplayNameAr(
  projectType: string | null | undefined,
): string {
  return projectTypeLabelAr(projectType)
}

export function resolveProjectDisplayName(
  projectId: string,
  projectsByType: Map<string, { project_type?: string | null }>,
): string {
  const project = projectsByType.get(projectId)
  if (project?.project_type) return projectDisplayNameAr(project.project_type)
  return unavailableLabel()
}

export function roadTooltipAr(
  roadName: string,
  score: number | null | undefined,
): string {
  if (score == null || !Number.isFinite(score)) {
    return `${roadName}\n${ROAD_RELIABILITY_LABEL_AR}: ${unavailableLabel()}`
  }
  return `${roadName}\n${ROAD_RELIABILITY_LABEL_AR}: ${score} من 100 — ${roadReliabilityStatusAr(score)}`
}

export function projectTooltipAr(
  projectName: string,
  statusLabel: string,
  score: number | null | undefined,
): string {
  const impact =
    score == null || !Number.isFinite(score)
      ? unavailableLabel()
      : `${score} من 100`
  return `${projectName}\n${statusLabel} · ${PROJECT_IMPACT_LABEL_AR}: ${impact}`
}

export function facilityTooltipAr(name: string, typeLabel: string): string {
  return `${name}\n${typeLabel}`
}

export function byDigRoadSummaryAr(projectCount: number): string {
  if (projectCount <= 0) {
    return 'لا توجد مشاريع قائمة على هذا الطريق في نطاق النموذج الحالي.'
  }
  return `يوجد على الطريق ${projectCount} مشاريع قائمة، مع فرص مرتفعة لتنسيق التنفيذ وتقليل تكرار الحفر.`
}

export function byDigProposedActionAr(hasProjects: boolean): string {
  if (!hasProjects) {
    return 'راجع حالة الطريق قبل تقديم طلب حفر جديد.'
  }
  return 'راجع المشاريع الحالية قبل تقديم طلب حفر جديد.'
}
