import { describe, expect, it } from 'vitest'

import { mapProviderStatusLabelAr } from './mapProviderStatus'

describe('mapProviderStatusLabelAr', () => {
  it('never claims a live TomTom connection while the schematic fallback is active', () => {
    expect(mapProviderStatusLabelAr('schematic-config')).not.toContain('حية')
    expect(mapProviderStatusLabelAr('schematic-error')).not.toContain('حية')
    expect(mapProviderStatusLabelAr('loading')).not.toContain('حية')
  })

  it('matches the required Arabic text for each provider state', () => {
    expect(mapProviderStatusLabelAr('loading')).toBe('جاري تحميل خريطة TomTom')
    expect(mapProviderStatusLabelAr('tomtom-live')).toBe('TomTom متصل — بيانات حية')
    expect(mapProviderStatusLabelAr('schematic-config')).toBe('وضع احتياطي — خريطة تخطيطية')
    expect(mapProviderStatusLabelAr('schematic-error')).toBe(
      'تعذر الاتصال بـTomTom — تم تشغيل الوضع الاحتياطي',
    )
  })
})
