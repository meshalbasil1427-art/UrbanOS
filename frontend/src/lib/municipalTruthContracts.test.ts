import { describe, expect, it } from 'vitest'

import {
  FORBIDDEN_AUTHORITY_PHRASES,
  FORBIDDEN_CONFLICT_PHRASES,
  FORBIDDEN_LIVE_DATA_PHRASES,
  FORBIDDEN_ROUTING_PHRASES,
  FORBIDDEN_SCHEDULING_PHRASES,
  candidatePairLabelAr,
  containsAnyPhrase,
  containsEnglishSentence,
  districtCountsAreDistinguished,
  isPositiveCoordinationLabelSafe,
  isTrafficEvidenceComplete,
} from './municipalTruthContracts'

describe('containsEnglishSentence', () => {
  it('flags a leaked English decision explanation', () => {
    expect(
      containsEnglishSentence('This project affects road R013 with reliability score 44.'),
    ).toBe(true)
  })

  it('allows Arabic text carrying IDs and acronyms', () => {
    expect(containsEnglishSentence('المشروع P031 على الطريق R013 بدرجة UII 70 من 100.')).toBe(
      false,
    )
  })
})

describe('forbidden phrase registers', () => {
  it('detects the unsupported live-data claim', () => {
    expect(
      containsAnyPhrase('بيانات مرور مسجّلة (ليست محاكاة)', FORBIDDEN_LIVE_DATA_PHRASES),
    ).toBe(true)
    expect(
      containsAnyPhrase('قراءات مرورية نموذجية ضمن بيانات العرض', FORBIDDEN_LIVE_DATA_PHRASES),
    ).toBe(false)
  })

  it('detects the unsupported execution-window claim', () => {
    expect(containsAnyPhrase('نافذة تنفيذ مبدئية للمراجعة', FORBIDDEN_SCHEDULING_PHRASES)).toBe(
      true,
    )
    expect(
      containsAnyPhrase(
        'لا تتوفر بيانات كافية لاقتراح موعد تنفيذ موثوق',
        FORBIDDEN_SCHEDULING_PHRASES,
      ),
    ).toBe(false)
  })

  it('detects the unsupported alternative-route claim', () => {
    expect(containsAnyPhrase('مسارات بديلة مبدئية للمراجعة', FORBIDDEN_ROUTING_PHRASES)).toBe(
      true,
    )
    expect(
      containsAnyPhrase('طرق متصلة قريبة في نموذج الشبكة', FORBIDDEN_ROUTING_PHRASES),
    ).toBe(false)
  })

  it('detects the confirmed-conflict framing', () => {
    expect(containsAnyPhrase('كشف تعارض المشاريع بين الجهات', FORBIDDEN_CONFLICT_PHRASES)).toBe(
      true,
    )
    expect(
      containsAnyPhrase('فرص التنسيق بين المشاريع قبل التنفيذ', FORBIDDEN_CONFLICT_PHRASES),
    ).toBe(false)
  })

  it('detects fake merge/reschedule authority', () => {
    expect(
      containsAnyPhrase('يُقترح مراجعة الدمج أو إعادة الجدولة', FORBIDDEN_AUTHORITY_PHRASES),
    ).toBe(true)
  })
})

describe('isTrafficEvidenceComplete', () => {
  it('requires observation count, unit, and source classification together', () => {
    expect(
      isTrafficEvidenceComplete({
        observationCount: 4,
        unit: 'مركبة/ساعة',
        sourceClassification: 'قراءة نموذجية',
      }),
    ).toBe(true)
  })

  it('rejects a value missing its unit', () => {
    expect(
      isTrafficEvidenceComplete({ observationCount: 4, sourceClassification: 'قراءة نموذجية' }),
    ).toBe(false)
  })

  it('rejects a value missing its source classification', () => {
    expect(isTrafficEvidenceComplete({ observationCount: 4, unit: 'مركبة/ساعة' })).toBe(false)
  })
})

describe('districtCountsAreDistinguished', () => {
  it('accepts counts whose total equals official plus analytical', () => {
    expect(
      districtCountsAreDistinguished({
        officialDistrictCount: 8,
        analyticalZoneCount: 4,
        renderedLayerCount: 0,
        totalDatasetCount: 12,
      }),
    ).toBe(true)
  })

  it('rejects an inconsistent total', () => {
    expect(
      districtCountsAreDistinguished({
        officialDistrictCount: 8,
        analyticalZoneCount: 4,
        renderedLayerCount: 0,
        totalDatasetCount: 0,
      }),
    ).toBe(false)
  })
})

describe('candidatePairLabelAr', () => {
  it('keeps candidate and high-priority counts distinct', () => {
    expect(candidatePairLabelAr(39, 1058)).toBe('1058 زوجًا مرشحًا للفحص · 39 حالة عالية الأولوية للمراجعة')
  })
})

describe('isPositiveCoordinationLabelSafe', () => {
  it('rejects a danger word for a Critical-band positive opportunity', () => {
    expect(isPositiveCoordinationLabelSafe('Critical', 'حرج')).toBe(false)
  })

  it('accepts a positive-opportunity label for a Critical band', () => {
    expect(isPositiveCoordinationLabelSafe('Critical', 'مرتفعة جدًا')).toBe(true)
  })

  it('does not constrain non-positive bands', () => {
    expect(isPositiveCoordinationLabelSafe('Low', 'منخفضة')).toBe(true)
  })
})
