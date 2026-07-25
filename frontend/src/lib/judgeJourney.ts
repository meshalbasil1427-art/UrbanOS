import type { DataProfile } from './dataProfile'

/**
 * Single typed configuration for the judge-facing decision journey. Every
 * step names the exact demo-truth entities it depends on so the preflight
 * check below can refuse to start the tour rather than let a step render a
 * dead, unclickable, or silently-broken card.
 */
export type JudgeStepId =
  | 'overview'
  | 'r003'
  | 'coordination'
  | 'p031'
  | 'preExecution'
  | 'closing'

export interface JudgeStep {
  id: JudgeStepId
  order: number
  titleAr: string
  descriptionAr: string
}

export const JUDGE_JOURNEY_STEPS: readonly JudgeStep[] = [
  {
    id: 'overview',
    order: 1,
    titleAr: 'النظرة العامة',
    descriptionAr: 'أولوية المراجعة البلدية والحالات الموثقة داخل النموذج.',
  },
  {
    id: 'r003',
    order: 2,
    titleAr: 'R003 — موثوقية الطريق',
    descriptionAr: 'أدلة موثوقية طريق أبي بكر الصديق وخطة إدارة الحركة.',
  },
  {
    id: 'coordination',
    order: 3,
    titleAr: 'P007 + P008 — فرصة التنسيق',
    descriptionAr: 'مراجعة النافذة الزمنية المشتركة بين المشروعين.',
  },
  {
    id: 'p031',
    order: 4,
    titleAr: 'P031 — نطاق التأثر',
    descriptionAr: 'أثر مشروع توسعة الطريق في حي العارض والمرافق المتأثرة.',
  },
  {
    id: 'preExecution',
    order: 5,
    titleAr: 'تقييم ما قبل التنفيذ',
    descriptionAr: 'تقييم R013 قبل بدء أي أعمال جديدة على المحور.',
  },
  {
    id: 'closing',
    order: 6,
    titleAr: 'معاينة التواصل مع السكان',
    descriptionAr: 'الخاتمة المناسبة لمراجعة التواصل مع السكان المتأثرين.',
  },
] as const

export const JUDGE_JOURNEY_STEP_COUNT = JUDGE_JOURNEY_STEPS.length

/** Drawer a step may need auto-opened inside the Map workspace. */
export type JudgeAutoOpenPanel = 'beforeYouDig' | 'residentCommunication' | null

export interface JudgePreflightInput {
  apiConnected: boolean
  runtimeProfile: DataProfile | null
  profileMismatch: boolean
  hasR003: boolean
  hasP007: boolean
  hasP008: boolean
  coordinationPairAvailable: boolean
  hasP031: boolean
  hasR013: boolean
}

export interface JudgePreflightResult {
  ok: boolean
  reasonsAr: string[]
}

/**
 * Every condition here corresponds to a step the journey will actually try
 * to open. If any fails, the tour must not start — there is no partial or
 * silent-no-op journey.
 */
export function evaluateJudgePreflight(input: JudgePreflightInput): JudgePreflightResult {
  const reasons: string[] = []

  if (!input.apiConnected) {
    reasons.push('تعذر الاتصال بخدمة منصة راصد — لا يمكن بدء وضع العرض دون اتصال فعلي بالخادم.')
  }
  if (!input.runtimeProfile) {
    reasons.push('تعذر تحديد نطاق البيانات الفعلي من الخادم.')
  }
  if (input.profileMismatch) {
    reasons.push('نطاق البيانات المتوقع في الواجهة لا يطابق نطاق البيانات الفعلي في الخادم.')
  }
  if (!input.hasR003) {
    reasons.push('حالة R003 (موثوقية الطريق) غير متاحة في النطاق الحالي.')
  }
  if (!input.hasP007 || !input.hasP008) {
    reasons.push('حالتا P007 و P008 غير متاحتين معًا في النطاق الحالي.')
  }
  if (!input.coordinationPairAvailable) {
    reasons.push('فرصة التنسيق بين P007 و P008 غير متاحة حاليًا.')
  }
  if (!input.hasP031) {
    reasons.push('حالة P031 (نطاق التأثر) غير متاحة — الجولة الموسعة تتطلب نطاق extended_demo.')
  }
  if (!input.hasR013) {
    reasons.push('حالة R013 (ما قبل التنفيذ) غير متاحة — الجولة الموسعة تتطلب نطاق extended_demo.')
  }

  return { ok: reasons.length === 0, reasonsAr: reasons }
}

export function judgeStepAt(index: number): JudgeStep {
  const clamped = Math.min(Math.max(index, 0), JUDGE_JOURNEY_STEPS.length - 1)
  return JUDGE_JOURNEY_STEPS[clamped]
}

export function judgeStepLabelAr(index: number): string {
  return `الخطوة ${index + 1} من ${JUDGE_JOURNEY_STEP_COUNT}`
}
