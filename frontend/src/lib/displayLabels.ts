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

export const UOI_BAND_AR: Record<string, string> = {
  Low: 'منخفض',
  Moderate: 'متوسط',
  High: 'عالٍ',
  Strong: 'قوي',
  Critical: 'حرج',
}

const ROAD_NAME_AR: Record<string, string> = {
  'King Salman Road (North Section)': 'طريق الملك سلمان — القسم الشمالي',
  'King Salman Road': 'طريق الملك سلمان',
  'King Fahd Road': 'طريق الملك فهد',
  'King Khalid Road': 'طريق الملك خالد',
  'King Abdulaziz Road': 'طريق الملك عبدالعزيز',
  'Anas bin Malik Road': 'طريق أنس بن مالك',
  'Anas Bin Malik Road': 'طريق أنس بن مالك',
  'Prince Turki bin Abdulaziz Al Awwal Road': 'طريق الأمير تركي بن عبدالعزيز الأول',
  'Prince Turki bin Abdulaziz Road': 'طريق الأمير تركي بن عبدالعزيز',
  'Prince Turki Road': 'طريق الأمير تركي',
  'Northern Ring Road Connector': 'الطريق الدائري الشمالي (وصل)',
  'Northern Ring Road': 'الطريق الدائري الشمالي',
  'Al Thumama Road': 'طريق الثمامة',
  'Abu Bakr Al Siddiq Road': 'طريق أبي بكر الصديق',
  'Prince Mohammed bin Salman Road': 'طريق الأمير محمد بن سلمان',
  'Al Olaya Street — Northern Section': 'شارع العليا — القسم الشمالي',
  'Al Olaya Northern Link': 'وصل العليا الشمالي',
  'Hittin Boulevard': 'شارع حطين',
  'Al Aqiq Street': 'شارع العقيق',
  'Imam Saud bin Faisal Road': 'طريق الإمام سعود بن فيصل',
  'Al Ghadeer Parkway': 'شارع الغدير',
  'Al Arid Main Corridor': 'المحور الرئيسي بحي العارض',
  'Al Arid Northern Link': 'الوصلة الشمالية بحي العارض',
  'Qurtubah Avenue': 'شارع قرطبة',
  'Khalid bin Al Walid Road Sector': 'قطاع طريق خالد بن الوليد',
  'Al Wadi Corridor': 'محور حي الوادي',
  'Uthman bin Affan Road Sector': 'قطاع طريق عثمان بن عفان',
  'Al Nuzha Main Street': 'الشارع الرئيسي بحي النزهة',
  'Eastern Ring Connector Sector': 'قطاع وصلة الدائري الشرقي',
}

const DISTRICT_AR: Record<string, string> = {
  'Al Malqa': 'حي الملقا',
  'Al Yasmin': 'حي الياسمين',
  'Al Narjis': 'حي النرجس',
  'Al Aqiq': 'حي العقيق',
  'Al Sahafa': 'حي الصحافة',
  'Al Ghadeer': 'حي الغدير',
  'Al Rabie': 'حي الربيع',
  Hittin: 'حي حطين',
  'Al Arid': 'حي العارض',
  Qurtubah: 'حي قرطبة',
  'Al Wadi': 'حي الوادي',
  'Al Nuzha': 'حي النزهة',
}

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

const AGENCY_BACKEND_AR: Record<string, string> = {
  Water: 'شركة المياه الوطنية',
  Sewage: 'شركة المياه الوطنية',
  Electricity: 'الشركة السعودية للكهرباء',
  Telecom: 'stc',
  Municipality: 'البلدية',
  utility: 'مرافق خدمية',
}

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

export function roadNameLabelAr(roadName: string | null | undefined): string {
  if (!roadName) return unavailableLabel()
  if (ROAD_NAME_AR[roadName]) return ROAD_NAME_AR[roadName]

  const normalized = roadName.toLowerCase()
  if (normalized.includes('king salman') && normalized.includes('north')) {
    return 'طريق الملك سلمان — القسم الشمالي'
  }
  if (normalized.includes('king salman')) return 'طريق الملك سلمان'
  if (normalized.includes('king fahd')) return 'طريق الملك فهد'
  if (normalized.includes('anas') && normalized.includes('malik')) return 'طريق أنس بن مالك'
  if (normalized.includes('prince turki')) return 'طريق الأمير تركي'
  if (normalized.includes('northern ring')) return 'الطريق الدائري الشمالي'

  return roadName
}

export function districtLabelAr(district: string | null | undefined): string {
  if (!district) return unavailableLabel()
  return DISTRICT_AR[district] ?? district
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

const FACILITY_NAME_AR: Record<string, string> = {
  'King Salman Medical Complex': 'مجمّع الملك سلمان الطبي',
  'Al Narjis Fire Station 3': 'مركز إطفاء النرجس 3',
  'Al Malqa Fire Station 12': 'مركز إطفاء الملقا 12',
  'North Riyadh Police Station': 'مركز شرطة شمال الرياض',
  'Al Sahafa Mosque': 'مسجد الصحافة',
  'Al Sahafa International School': 'مدرسة الصحافة الدولية',
  'Prince Mohammed Health Center': 'مركز الأمير محمد الصحي',
  'Al Yasmin Fire Unit': 'وحدة إطفاء الياسمين',
  'Al Rabie Community Mosque': 'مسجد الربيع المجتمعي',
  'Al Rabie Civil Defense Unit': 'وحدة الدفاع المدني بالربيع',
  'Hittin Police Outpost': 'نقطة شرطة حطين',
  'Hittin Secondary School': 'ثانوية حطين',
  'Al Aqiq Neighborhood Mosque': 'مسجد حي العقيق',
  'Imam Saud Medical Clinic': 'عيادة الإمام سعود الطبية',
  'Al Narjis Emergency Care Annex': 'ملحق رعاية الطوارئ بالنرجس',
  'Northern Ring Emergency Center': 'مركز طوارئ الدائري الشمالي',
  'Ring Road Police Patrol Base': 'قاعدة دوريات شرطة الطريق الدائري',
  'Al Ghadeer Primary School': 'ابتدائية الغدير',
  'Al Ghadeer Mosque': 'مسجد الغدير',
  'Anas bin Malik Health Center': 'مركز أنس بن مالك الصحي',
  'Extended Demo Hospital 1': 'مستشفى العارض النموذجي 1',
  'Extended Demo Hospital 2': 'مستشفى العارض النموذجي 2',
  'Extended Demo Hospital 3': 'مستشفى العارض النموذجي 3',
  'Extended Demo Fire Station 4': 'مركز إطفاء العارض النموذجي 4',
  'Extended Demo School 5': 'مدرسة العارض النموذجية 5',
  'Extended Demo Mosque 6': 'مسجد العارض النموذجي 6',
  'Extended Demo Hospital 7': 'مستشفى قرطبة النموذجي 7',
  'Extended Demo Fire Station 8': 'مركز إطفاء قرطبة النموذجي 8',
  'Extended Demo School 9': 'مدرسة الوادي النموذجية 9',
  'Extended Demo Mosque 10': 'مسجد الوادي النموذجي 10',
  'Extended Demo Hospital 11': 'مستشفى النزهة النموذجي 11',
  'Extended Demo Fire Station 12': 'مركز إطفاء النزهة النموذجي 12',
  'Extended Demo School 13': 'مدرسة العارض النموذجية 13',
  'Extended Demo Mosque 14': 'مسجد العارض النموذجي 14',
  'Extended Demo Hospital 15': 'مستشفى قرطبة النموذجي 15',
  'Extended Demo Fire Station 16': 'مركز إطفاء قرطبة النموذجي 16',
}

export function roadTypeLabelAr(roadType: string | null | undefined): string {
  if (!roadType) return unavailableLabel()
  return ROAD_TYPE_AR[roadType] ?? roadType
}

export function facilityNameLabelAr(name: string | null | undefined): string {
  if (!name) return unavailableLabel()
  if (FACILITY_NAME_AR[name]) return FACILITY_NAME_AR[name]
  const synthetic = /^Extended Demo (Hospital|Fire Station|School|Mosque) (\d+)$/.exec(name)
  if (synthetic) {
    const type = {
      Hospital: 'مستشفى',
      'Fire Station': 'مركز إطفاء',
      School: 'مدرسة',
      Mosque: 'مسجد',
    }[synthetic[1]]
    return `${type} نموذجي ${synthetic[2]}`
  }
  return name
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

export function surfaceAgeRegisteredLabelAr(years: number | null | undefined): string {
  if (years === null || years === undefined || !Number.isFinite(years)) {
    return unavailableLabel()
  }
  return `${years} سنة`
}

export function formatDatasetCountsAr(counts: Record<string, number | undefined>): string {
  return [
    `الطرق: ${counts.roads ?? 0}`,
    `المشاريع: ${counts.projects ?? 0}`,
    `المرافق: ${counts.facilities ?? 0}`,
    `الأحياء: ${counts.districts ?? 0}`,
  ].join(' · ')
}

export function formatProjectDateRange(
  start: string | null | undefined,
  end: string | null | undefined,
): string {
  const hasStart = typeof start === 'string' && start.trim().length > 0
  const hasEnd = typeof end === 'string' && end.trim().length > 0
  if (hasStart && hasEnd) {
    if (end < start) {
      return `${start} — ${end} (تحقق من البيانات)`
    }
    return `${start} — ${end}`
  }
  if (hasStart) return start
  if (hasEnd) return end
  return unavailableLabel()
}

export function projectTypeLabelAr(projectType: string | null | undefined): string {
  if (!projectType) return unavailableLabel()
  if (PROJECT_TYPE_AR[projectType]) return PROJECT_TYPE_AR[projectType]

  return 'نشاط بنية تحتية نموذجي'
}

function matchesAny(value: string, patterns: RegExp[]): boolean {
  return patterns.some((pattern) => pattern.test(value))
}

/**
 * Prototype display label for executing agency — not an official assignment claim.
 */
export function agencyLabelAr(
  agency: string | null | undefined,
  projectType: string | null | undefined,
): string {
  const type = (projectType ?? '').toLowerCase()
  const ag = (agency ?? '').toLowerCase()

  if (
    matchesAny(type, [
      /pipeline/,
      /sewer/,
      /sewage/,
      /drainage/,
      /water/,
      /hydrant/,
      /leak/,
      /main_line/,
      /storm_drain/,
      /manhole/,
    ]) ||
    ag === 'water' ||
    ag === 'sewage'
  ) {
    return 'شركة المياه الوطنية'
  }

  if (
    matchesAny(type, [/electric/, /power/, /cable/, /streetlight/, /substation/]) ||
    ag === 'electricity'
  ) {
    return 'الشركة السعودية للكهرباء'
  }

  if (
    matchesAny(type, [/fiber/, /telecom/, /5g/, /tower/]) ||
    ag === 'telecom'
  ) {
    return 'stc'
  }

  if (ag === 'municipality') {
    return 'البلدية'
  }

  if (
    matchesAny(type, [
      /road/,
      /asphalt/,
      /resurfacing/,
      /widening/,
      /pavement/,
      /sidewalk/,
      /intersection/,
      /bridge/,
      /median/,
      /speed_bump/,
    ])
  ) {
    return 'البلدية'
  }

  if (ag === 'utility' || type.includes('utility')) {
    return 'مرافق خدمية'
  }

  if (agency && AGENCY_BACKEND_AR[agency]) {
    return AGENCY_BACKEND_AR[agency]
  }

  if (agency) return 'جهة تنفيذ نموذجية'
  return unavailableLabel()
}

/** Large-scale Riyadh coordination context — display label only. */
export function riyadhCoordinationLabelAr(): string {
  return 'الهيئة الملكية لمدينة الرياض'
}
