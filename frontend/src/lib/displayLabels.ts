/** Arabic display labels — backend keys/values stay unchanged in data logic. */

export const PROTOTYPE_DISCLAIMER_AR =
  'بيانات مكانية تقريبية للنموذج الأولي وليست بيانات GIS رسمية.'

/** Stage G2-C — operational decision map trust wording. */
export const MAP_TRUST_TITLE_AR = 'خريطة القرار التشغيلية — الرياض'

export const MAP_OSM_GEOMETRY_TRUST_AR =
  'هندسة مكانية متوافقة مع بيانات OpenStreetMap لأغراض النموذج، وليست بيانات GIS بلدية رسمية.'

export const MAP_DISTRICT_OSM_BOUNDARY_NOTE_AR =
  'حدود مكانية متوافقة مع بيانات OpenStreetMap لأغراض النموذج.'

export const MAP_DERIVED_POSITION_NOTE_AR =
  'تموضع نموذجي مشتق من ارتباط العنصر بالطريق، وليس إحداثيات تنفيذ رسمية.'

export const MAP_MODEL_TIME_TRUST_AR =
  'تُحسب المؤشرات وفق تاريخ مرجع بيانات النموذج: 15 يونيو 2025، وليست بيانات تشغيل لحظية.'

export const MAP_OSM_ATTRIBUTION_AR =
  'بيانات هندسة الطرق والأحياء في طبقة منصة راصد مستمدة من منهجية متوافقة مع OpenStreetMap؛ خرائط Google تعرض الطبقة الأساسية فقط ولا توفّر هندسة منصة راصد.'

export const MAP_BEFORE_YOU_DIG_CTA_AR = 'قبل أن تحفر'

export const MAP_BEFORE_YOU_DIG_READ_ONLY_AR =
  'ملخص سياقي للقراءة فقط ضمن النموذج الأولي؛ لا ينشئ طلبًا أو تصريحًا.'

export const MAP_BEFORE_YOU_DIG_NEXT_AR = 'رفع التوصية للاعتماد'

export const MAP_BEFORE_YOU_DIG_NEXT_HINT_AR =
  'غير متاح في النموذج الأولي — الإجراء الفعلي يتطلب تكاملًا مع سير العمل البلدي.'

export const MAP_ROAD_EMPTY_SPATIAL_AR =
  'لا تتوفر مشاريع أو مرافق مرتبطة بهذا الطريق في نطاق النموذج الحالي.'

export const APPROXIMATE_POSITION_BADGE_AR = 'تموضع تقريبي'

export const PROTOTYPE_DATA_BADGE_AR = 'بيانات نموذجية'

export const MAP_PROJECT_POSITION_NOTE_SHORT_AR =
  'الموقع تقريبي ومشتق من ارتباط المشروع بالطريق.'

export const MAP_BEFORE_YOU_DIG_NEED_ROAD_AR =
  'اختر طريقًا أولًا لعرض ملخص ما قبل الحفر.'

export const MAP_EMPTY_SELECTION_AR = 'اختر طريقًا أو مشروعًا للبدء'

export const MAP_MODEL_BADGE_UNTIL_AR = 'بيانات النموذج حتى 15 يونيو 2025'

export const MAP_REASONS_TITLE_AR = 'أسباب التوصية'
export const MAP_IMPACT_LEVEL_LABEL_AR = 'مستوى أثر المشروع'
export const MAP_ROAD_INFO_TITLE_AR = 'معلومات الطريق'

/** Retained for legacy screens outside the active map experience. */
export const MAP_TRUST_DISCLAIMER_AR = MAP_OSM_GEOMETRY_TRUST_AR

export const MAP_TEMPORARY_LAYER_TOGGLE_AR = 'طبقة البيانات النموذجية المؤقتة'

export const MAP_TEMPORARY_POSITION_BADGE_AR = 'تموضع مؤقت — قيد المراجعة المكانية'

export const MAP_SPATIAL_PREP_NOTE_AR =
  'يجري تجهيز الطبقات المكانية وربطها بمسارات الطرق والأحياء الصحيحة للعرض النموذجي.'

export const GOOGLE_MAPS_CONFIG_MISSING_TITLE_AR = 'إعدادات خرائط Google غير مكتملة'

export const GOOGLE_MAPS_CONFIG_MISSING_BODY_AR =
  'أضف مفتاح Maps JavaScript API ومعرّف الخريطة إلى ملف البيئة المحلي ثم أعد تشغيل خادم الواجهة.'

export const MODEL_REFERENCE_CONTEXT_NOTE_AR =
  'تُحسب المؤشرات والقرارات وفق التاريخ المرجعي لبيانات النموذج، وليست بيانات تشغيل لحظية.'

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
]

/** Format ISO date (YYYY-MM-DD) as Arabic display, e.g. 15 يونيو 2025. */
export function formatModelReferenceDateAr(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!match) return isoDate
  const year = match[1]
  const monthIndex = Number(match[2]) - 1
  const day = String(Number(match[3]))
  const monthName = ARABIC_MONTHS[monthIndex]
  if (!monthName) return isoDate
  return `${day} ${monthName} ${year}`
}

export function modelReferenceDateLabelAr(isoDate: string): string {
  return `تاريخ مرجع بيانات النموذج: ${formatModelReferenceDateAr(isoDate)}`
}

export function modelDataUntilBadgeAr(isoDate = '2025-06-15'): string {
  return `بيانات النموذج حتى ${formatModelReferenceDateAr(isoDate)}`
}

/** Calendar-day duration between ISO dates inclusive of start, exclusive of end+1 via UTC day math. */
export function projectDurationDays(
  start: string | null | undefined,
  end: string | null | undefined,
): number | null {
  if (!start || !end) return null
  const startMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(start.trim())
  const endMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(end.trim())
  if (!startMatch || !endMatch) return null
  const startUtc = Date.UTC(
    Number(startMatch[1]),
    Number(startMatch[2]) - 1,
    Number(startMatch[3]),
  )
  const endUtc = Date.UTC(
    Number(endMatch[1]),
    Number(endMatch[2]) - 1,
    Number(endMatch[3]),
  )
  const days = Math.round((endUtc - startUtc) / 86_400_000)
  return Number.isFinite(days) ? Math.abs(days) : null
}

export function formatProjectScheduleAr(
  start: string | null | undefined,
  end: string | null | undefined,
): { startLabel: string; endLabel: string; durationLabel: string } {
  const startLabel = start
    ? `تاريخ البدء: ${formatModelReferenceDateAr(start)}`
    : `تاريخ البدء: ${unavailableLabel()}`
  const endLabel = end
    ? `تاريخ الانتهاء: ${formatModelReferenceDateAr(end)}`
    : `تاريخ الانتهاء: ${unavailableLabel()}`
  const days = projectDurationDays(start, end)
  const durationLabel =
    days != null ? `المدة: ${days} يومًا` : `المدة: ${unavailableLabel()}`
  return { startLabel, endLabel, durationLabel }
}

export const PHASED_JOURNEY_NOTE_AR =
  'سيتم بناء رحلة منصة راصد على مراحل: ملف الشارع، الخط الزمني، التعارضات، أثر المشروع، ثم الخريطة.'

export const URI_BAND_AR: Record<string, string> = {
  Critical: 'حرجة',
  Poor: 'ضعيفة',
  Fair: 'متوسطة',
  Good: 'جيدة',
  Excellent: 'ممتازة',
}

export const UII_BAND_AR: Record<string, string> = {
  Low: 'منخفض',
  Moderate: 'متوسط',
  High: 'عالٍ',
  Severe: 'شديد',
  Critical: 'حرج',
}

/**
 * UOI is a positive coordination-opportunity score (higher = stronger
 * opportunity), never a danger/conflict indicator — a Critical band must
 * never render as "حرج" (CR-008).
 */
export const UOI_BAND_AR: Record<string, string> = {
  Low: 'منخفضة',
  Moderate: 'متوسطة',
  High: 'عالية',
  Strong: 'مرتفعة',
  Critical: 'مرتفعة جدًا',
}

/**
 * Real Riyadh road names — only for roads whose geometry was confirmed
 * (>=50% length share) inside their claimed real district (HD-01).
 */
const ROAD_NAME_AR: Record<string, string> = {
  'King Salman Road': 'طريق الملك سلمان',
  'King Fahd Road': 'طريق الملك فهد',
  'King Khalid Road': 'طريق الملك خالد',
  'King Abdulaziz Road': 'طريق الملك عبدالعزيز',
}

export const PROTOTYPE_ANALYTICAL_CORRIDOR_AR = 'محور تحليلي نموذجي ضمن نطاق العرض'

/** True only for a verified real Riyadh road name — never a prototype placeholder. */
export function isVerifiedRealRoadName(roadName: string | null | undefined): boolean {
  return !!roadName && roadName in ROAD_NAME_AR
}

/**
 * Real OSM-derived Riyadh districts (verified administrative boundaries).
 */
const DISTRICT_AR: Record<string, string> = {
  'Al Malqa': 'حي الملقا',
  'Al Yasmin': 'حي الياسمين',
  'Al Narjis': 'حي النرجس',
  'Al Aqiq': 'حي العقيق',
  'Al Sahafa': 'حي الصحافة',
  'Al Ghadeer': 'حي الغدير',
  'Al Rabie': 'حي الربيع',
  Hittin: 'حي حطين',
}

export const PROTOTYPE_ANALYSIS_ZONE_AR = 'نطاق تحليل نموذجي'

export const UNRESOLVED_DISTRICT_AR = 'ضمن نطاق نموذجي — الربط بالحي غير مثبت هندسيًا'

const PROJECT_TYPE_AR: Record<string, string> = {
  road_resurfacing: 'إعادة سفلتة الطريق',
  pipeline_replacement: 'استبدال خطوط المياه',
  fiber_installation: 'تمديدات ألياف بصرية',
  electrical_maintenance: 'صيانة شبكة كهرباء',
  main_line_repair: 'إصلاح خط رئيسي',
  utility_maintenance: 'صيانة مرافق خدمية',
  sidewalk_upgrade: 'تحسين أرصفة',
  sidewalk_expansion: 'توسعة الأرصفة',
  drainage_work: 'أعمال تصريف سيول',
  drainage_upgrade: 'ترقية شبكة التصريف',
  road_widening: 'توسعة الطريق',
  cable_upgrade: 'ترقية كابلات',
  intersection_improvement: 'تحسين تقاطعات',
  streetlight_upgrade: 'ترقية الإنارة',
  substation_connection: 'ربط محطة فرعية',
  bridge_maintenance: 'صيانة جسر',
  storm_drain_cleaning: 'تنظيف تصريف السيول',
  manhole_rehabilitation: 'إعادة تأهيل المناهل',
  pavement_marking: 'تخطيط الأرصفة',
  hydrant_installation: 'تركيب صنابير الحريق',
  leak_detection: 'كشف تسربات',
  speed_bump_installation: 'تركيب مطبات',
  median_landscaping: 'تنسيق الجزيرة الوسطية',
  '5g_tower_installation': 'تركيب أبراج الجيل الخامس',
}

/**
 * Prototype agency labels — keyed strictly by the stored `agency` field.
 * No real institution names. HD-04: synthetic projects must never be
 * attributed to real organizations, and the label must never be
 * overridden by a project-type inference that contradicts stored truth.
 */
const AGENCY_PROTOTYPE_AR: Record<string, string> = {
  Water: 'جهة مياه — نموذج عرض',
  Sewage: 'جهة مياه — نموذج عرض',
  Electricity: 'جهة كهرباء — نموذج عرض',
  Telecom: 'جهة اتصالات — نموذج عرض',
  Municipality: 'جهة بلدية — نموذج عرض',
  utility: 'جهة خدمية — نموذج عرض',
}

export const FACILITY_PROTOTYPE_CLASSIFICATION_AR = 'مرفق نموذجي ضمن بيانات العرض'

/**
 * Generic prototype facility labels by type — HD-03: no facility in the
 * current dataset carries recorded provenance, so every facility is
 * presented by role and context rather than an invented proper name.
 */
const FACILITY_TYPE_GENERIC_LABEL_AR: Record<string, string> = {
  hospital: 'مركز صحي ضمن نطاق التأثر',
  school: 'مدرسة ضمن نطاق التأثر',
  mosque: 'مسجد قريب من نطاق المشروع',
  fire_station: 'مركز دفاع مدني ضمن نطاق التأثر',
  police: 'مرفق خدمي ضمن نطاق التأثر',
}

const FACILITY_GENERIC_FALLBACK_AR = 'مرفق خدمي ضمن نطاق التأثر'

export function unavailableLabel(): string {
  return 'غير متوفر'
}

export function uriBandLabelAr(band: string | undefined): string {
  if (!band) return unavailableLabel()
  return URI_BAND_AR[band] ?? band
}

export function uiiBandLabelAr(band: string | undefined): string {
  if (!band) return unavailableLabel()
  return UII_BAND_AR[band] ?? band
}

export function uoiBandLabelAr(band: string | undefined): string {
  if (!band) return unavailableLabel()
  return UOI_BAND_AR[band] ?? band
}

const PROTOTYPE_ANALYTICAL_CORRIDOR_PATTERN = /^Prototype Analytical Corridor \d+$/
const PROTOTYPE_ANALYSIS_ZONE_PATTERN = /^Prototype Analysis Zone (\d+)$/
const UNRESOLVED_DISTRICT_PATTERN = /^Unresolved Analytical Segment/

export function roadNameLabelAr(roadName: string | null | undefined): string {
  if (!roadName) return unavailableLabel()
  if (ROAD_NAME_AR[roadName]) return ROAD_NAME_AR[roadName]
  if (PROTOTYPE_ANALYTICAL_CORRIDOR_PATTERN.test(roadName)) {
    return PROTOTYPE_ANALYTICAL_CORRIDOR_AR
  }
  return roadName
}

export function districtLabelAr(district: string | null | undefined): string {
  if (!district) return unavailableLabel()
  if (DISTRICT_AR[district]) return DISTRICT_AR[district]
  if (UNRESOLVED_DISTRICT_PATTERN.test(district)) return UNRESOLVED_DISTRICT_AR
  const zoneMatch = PROTOTYPE_ANALYSIS_ZONE_PATTERN.exec(district)
  if (zoneMatch) return `${PROTOTYPE_ANALYSIS_ZONE_AR} ${zoneMatch[1]}`
  return district
}

const ROAD_TYPE_AR: Record<string, string> = {
  arterial: 'طريق شرياني',
  collector: 'طريق تجميعي',
  local: 'طريق محلي',
  primary: 'طريق رئيسي',
  secondary: 'طريق ثانوي',
  highway: 'طريق سريع',
}

const PROJECT_STATUS_AR: Record<string, string> = {
  planned: 'مخطط',
  in_progress: 'قيد التنفيذ',
  completed: 'مكتمل',
}

const PROJECT_PRIORITY_AR: Record<string, string> = {
  low: 'منخفضة',
  medium: 'متوسطة',
  high: 'عالية',
  critical: 'حرجة',
}

const COMPLAINT_CATEGORY_AR: Record<string, string> = {
  flooding: 'تجمع مياه',
  street_lighting: 'إنارة الشوارع',
  traffic_signal: 'إشارة مرور',
  road_damage: 'تلف في الطريق',
  construction_noise: 'ضوضاء أعمال',
  debris: 'مخلفات',
  sidewalk_obstruction: 'عرقلة الرصيف',
  pothole: 'حفر',
}

const COMPLAINT_SEVERITY_AR: Record<string, string> = {
  low: 'منخفضة',
  medium: 'متوسطة',
  high: 'عالية',
  critical: 'حرجة',
}

const COMPLAINT_STATUS_AR: Record<string, string> = {
  open: 'مفتوح',
  closed: 'مغلق',
  in_progress: 'قيد المعالجة',
  in_review: 'قيد المراجعة',
  resolved: 'تمت المعالجة',
}

const FACILITY_TYPE_AR: Record<string, string> = {
  hospital: 'مستشفى',
  school: 'مدرسة',
  mosque: 'مسجد',
  fire_station: 'مركز إطفاء',
  police: 'مركز شرطة',
}

export function roadTypeLabelAr(roadType: string | null | undefined): string {
  if (!roadType) return unavailableLabel()
  return ROAD_TYPE_AR[roadType] ?? roadType
}

/**
 * Generic prototype facility label from facility type only. No facility in
 * the current dataset carries recorded provenance, so no proper name is
 * ever displayed (HD-03).
 */
export function facilityNameLabelAr(facilityType: string | null | undefined): string {
  if (!facilityType) return FACILITY_GENERIC_FALLBACK_AR
  return FACILITY_TYPE_GENERIC_LABEL_AR[facilityType] ?? FACILITY_GENERIC_FALLBACK_AR
}

export function projectStatusLabelAr(status: string | null | undefined): string {
  if (!status) return unavailableLabel()
  return PROJECT_STATUS_AR[status] ?? status
}

export function projectPriorityLabelAr(priority: string | null | undefined): string {
  if (!priority) return unavailableLabel()
  return PROJECT_PRIORITY_AR[priority] ?? priority
}

export function complaintCategoryLabelAr(category: string | null | undefined): string {
  if (!category) return unavailableLabel()
  return COMPLAINT_CATEGORY_AR[category] ?? category.replace(/_/g, ' ')
}

export function complaintSeverityLabelAr(severity: string | null | undefined): string {
  if (!severity) return unavailableLabel()
  return COMPLAINT_SEVERITY_AR[severity] ?? severity
}

export function complaintStatusLabelAr(status: string | null | undefined): string {
  if (!status) return unavailableLabel()
  return COMPLAINT_STATUS_AR[status] ?? status
}

export function facilityTypeLabelAr(facilityType: string | null | undefined): string {
  if (!facilityType) return unavailableLabel()
  return FACILITY_TYPE_AR[facilityType] ?? facilityType.replace(/_/g, ' ')
}

function arabicDigits(value: number): string {
  return String(value).replace(/[0-9]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)])
}

/**
 * Natural-Arabic road age wording with correct number agreement (HD-06).
 * Mirrors backend/app/services/municipal_truth_validators.py's
 * format_road_age_ar so both layers describe the same derived truth the
 * same way — never the incorrect "N سنة" pattern.
 */
export function surfaceAgeRegisteredLabelAr(years: number | null | undefined): string {
  if (years === null || years === undefined || !Number.isFinite(years)) {
    return unavailableLabel()
  }
  const rounded = Math.round(years)
  if (years < 1) return 'أقل من عام'
  if (rounded === 1) return 'عام واحد تقريبًا'
  if (rounded === 2) return 'عامان تقريبًا'
  if (rounded >= 3 && rounded <= 10) return `${arabicDigits(rounded)} أعوام تقريبًا`
  return `${arabicDigits(rounded)} عامًا تقريبًا`
}

export function formatDatasetCountsAr(counts: Record<string, number | undefined>): string {
  return [
    `الطرق: ${counts.roads ?? 0}`,
    `المشاريع: ${counts.projects ?? 0}`,
    `المرافق: ${counts.facilities ?? 0}`,
    `الأحياء: ${counts.districts ?? 0}`,
  ].join(' · ')
}

/** Natural-Arabic date range — never a raw ISO string in RTL text. */
export function formatProjectDateRange(
  start: string | null | undefined,
  end: string | null | undefined,
): string {
  const hasStart = typeof start === 'string' && start.trim().length > 0
  const hasEnd = typeof end === 'string' && end.trim().length > 0
  if (hasStart && hasEnd) {
    if (end < start) {
      return `من ${formatModelReferenceDateAr(start)} إلى ${formatModelReferenceDateAr(end)} (تحقق من البيانات)`
    }
    return `من ${formatModelReferenceDateAr(start)} إلى ${formatModelReferenceDateAr(end)}`
  }
  if (hasStart) return formatModelReferenceDateAr(start)
  if (hasEnd) return formatModelReferenceDateAr(end)
  return unavailableLabel()
}

export function projectTypeLabelAr(projectType: string | null | undefined): string {
  if (!projectType) return unavailableLabel()
  if (PROJECT_TYPE_AR[projectType]) return PROJECT_TYPE_AR[projectType]

  return 'نشاط بنية تحتية نموذجي'
}

/**
 * Prototype display label for executing agency — HD-04: keyed strictly by
 * the stored `agency` field, never inferred or overridden from project
 * type. No real institution names are ever returned.
 */
export function agencyLabelAr(agency: string | null | undefined): string {
  if (!agency) return unavailableLabel()
  return AGENCY_PROTOTYPE_AR[agency] ?? 'جهة خدمية — نموذج عرض'
}
