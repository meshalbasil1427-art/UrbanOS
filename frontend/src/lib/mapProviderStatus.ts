/**
 * Typed TomTom map provider state. `tomtom-live` may only be declared once a
 * base tile has actually loaded — never from API-key presence alone — so the
 * Arabic status text never claims a live connection during a schematic
 * fallback.
 */
export type MapProviderStatus =
  | 'loading'
  | 'tomtom-live'
  | 'schematic-config'
  | 'schematic-error'

export function mapProviderStatusLabelAr(status: MapProviderStatus): string {
  switch (status) {
    case 'loading':
      return 'جاري تحميل خريطة TomTom'
    case 'tomtom-live':
      return 'TomTom متصل — بيانات حية'
    case 'schematic-config':
      return 'وضع احتياطي — خريطة تخطيطية'
    case 'schematic-error':
      return 'تعذر الاتصال بـTomTom — تم تشغيل الوضع الاحتياطي'
  }
}
