export type ProductStep =
  | 'overview'
  | 'roadFile'
  | 'conflicts'
  | 'trafficImpact'
  | 'map'

export const PRODUCT_STEPS: { id: ProductStep; label: string }[] = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'roadFile', label: 'ملف الشارع' },
  { id: 'conflicts', label: 'تعارضات المشاريع' },
  { id: 'trafficImpact', label: 'أثر المشروع على المرور' },
  { id: 'map', label: 'الخريطة المكانية' },
]

export const PLACEHOLDER_COPY: Record<
  Exclude<ProductStep, 'overview'>,
  { title: string; body: string }
> = {
  roadFile: {
    title: 'ملف الشارع',
    body: 'سيتم في هذه المرحلة عرض ملف الشارع: الطريق، المشاريع المرتبطة، المرافق، والبلاغات في سياق واحد.',
  },
  conflicts: {
    title: 'تعارضات المشاريع',
    body: 'سيتم في هذه المرحلة عرض تعارضات المشاريع والتنسيق المطلوب بين الجهات على نفس الممر.',
  },
  trafficImpact: {
    title: 'أثر المشروع على المرور',
    body: 'سيتم في هذه المرحلة شرح أثر المشروع على الحركة المرورية والسكان بناءً على مؤشر UII وتنبيهات القرار.',
  },
  map: {
    title: 'الخريطة المكانية',
    body: 'سيتم في هذه المرحلة استخدام الخريطة كطبقة مكانية مساندة — وليس كواجهة المنتج الرئيسية.',
  },
}
