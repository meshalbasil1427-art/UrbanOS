/**
 * P1-RX municipal truth contracts — shared validators for claims that must
 * never leak into the Arabic jury journey. Mirrors
 * backend/app/services/municipal_truth_validators.py so both layers agree
 * on the same forbidden-phrase vocabulary.
 */

/** Two consecutive 4+ letter English words — signals a leaked English sentence. */
export const ENGLISH_SENTENCE_PATTERN = /[A-Za-z]{4,}\s+[A-Za-z]{4,}/

export const FORBIDDEN_LIVE_DATA_PHRASES = ['ليست محاكاة', 'بيانات مرور مسجّلة'] as const

export const FORBIDDEN_SCHEDULING_PHRASES = ['نافذة تنفيذ'] as const

export const FORBIDDEN_ROUTING_PHRASES = ['مسارات بديلة', 'مسار بديل'] as const

export const FORBIDDEN_CONFLICT_PHRASES = ['تعارض المشاريع', 'كشف تعارض'] as const

export const FORBIDDEN_AUTHORITY_PHRASES = [
  'يُقترح مراجعة الدمج أو إعادة الجدولة',
  'اعتماد التنفيذ',
] as const

export const FORBIDDEN_DANGER_LABELS_FOR_POSITIVE_SCORE = ['حرج', 'حرجة'] as const

export function containsEnglishSentence(text: string): boolean {
  return ENGLISH_SENTENCE_PATTERN.test(text)
}

export function containsAnyPhrase(text: string, phrases: readonly string[]): boolean {
  return phrases.some((phrase) => text.includes(phrase))
}

export interface TrafficEvidenceLine {
  observationCount: number
  unit: string
  sourceClassification: string
}

/** A traffic evidence line is jury-safe only when count, unit, and source class are all present. */
export function isTrafficEvidenceComplete(line: Partial<TrafficEvidenceLine>): boolean {
  return (
    typeof line.observationCount === 'number' &&
    line.observationCount > 0 &&
    typeof line.unit === 'string' &&
    line.unit.trim().length > 0 &&
    typeof line.sourceClassification === 'string' &&
    line.sourceClassification.trim().length > 0
  )
}

export interface DistrictCountSemantics {
  officialDistrictCount: number
  analyticalZoneCount: number
  renderedLayerCount: number
  totalDatasetCount: number
}

/**
 * The four district-related numbers must never collapse into one ambiguous
 * figure: official boundaries, prototype analytical zones, what is
 * currently rendered, and the total dataset record count are each distinct
 * facts the UI must be able to state separately.
 */
export function districtCountsAreDistinguished(counts: DistrictCountSemantics): boolean {
  return counts.totalDatasetCount === counts.officialDistrictCount + counts.analyticalZoneCount
}

export function candidatePairLabelAr(highPriorityCount: number, candidateCount: number): string {
  return `${candidateCount} زوجًا مرشحًا للفحص · ${highPriorityCount} حالة عالية الأولوية للمراجعة`
}

/** A UOI band label must never use a danger word for a positive coordination score. */
export function isPositiveCoordinationLabelSafe(band: string, label: string): boolean {
  if (band !== 'Critical' && band !== 'Strong') return true
  return !FORBIDDEN_DANGER_LABELS_FOR_POSITIVE_SCORE.includes(
    label as (typeof FORBIDDEN_DANGER_LABELS_FOR_POSITIVE_SCORE)[number],
  )
}
