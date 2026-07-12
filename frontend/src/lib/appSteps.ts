export type AppStep = 'overview' | 'priorities' | 'decision' | 'map'

export const APP_STEPS: { id: AppStep; label: string }[] = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'priorities', label: 'أولويات المراجعة' },
  { id: 'decision', label: 'تحليل القرار' },
  { id: 'map', label: 'الخريطة المكانية' },
]
