export type ProductStep =
  | 'overview'
  | 'roadFile'
  | 'conflicts'
  | 'trafficImpact'
  | 'readiness'
  | 'map'

export const PRODUCT_STEPS: { id: ProductStep; label: string }[] = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'roadFile', label: 'جواز الشارع' },
  { id: 'conflicts', label: 'التنسيق والتعارض' },
  { id: 'trafficImpact', label: 'أثر المشروع' },
  { id: 'readiness', label: 'الجاهزية' },
  { id: 'map', label: 'الخريطة' },
]

export const PLACEHOLDER_COPY: Record<
  Exclude<ProductStep, 'overview' | 'readiness'>,
  { title: string; body: string }
> = {
  roadFile: {
    title: 'جواز الشارع',
    body: 'سيتم في هذه المرحلة عرض ملف الشارع: الطريق، المشاريع المرتبطة، المرافق، والبلاغات في سياق واحد.',
  },
  conflicts: {
    title: 'التنسيق والتعارض',
    body: 'سيتم في هذه المرحلة عرض تعارضات المشاريع والتنسيق المطلوب بين الجهات على نفس الممر.',
  },
  trafficImpact: {
    title: 'أثر المشروع',
    body: 'سيتم في هذه المرحلة شرح أثر المشروع على الحركة المرورية والسكان بناءً على مستوى أثر المشروع وتنبيهات القرار.',
  },
  map: {
    title: 'الخريطة',
    body: 'خريطة القرار التشغيلية لعرض الطرق والمشاريع والمرافق في سياق بلدي موحّد.',
  },
}
