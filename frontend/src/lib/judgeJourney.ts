import type { DataProfile } from './dataProfile'

/**
 * Single typed configuration for the judge-facing decision journey. Every
 * step names the exact demo-truth entities it depends on so the preflight
 * check below can refuse to start the tour rather than let a step render a
 * dead, unclickable, or silently-broken card.
 *
 * P1-RX (HD-07): the anchors below were recalculated after the geography,
 * temporal, and road-age corrections and approved at the mandatory
 * recalculation checkpoint (P1_RX_RECALCULATED_CASES.md) — R001 (real,
 * geometry-confirmed road), P002 (highest-impact project on R001), and the
 * P001+P002 coordination pair (both genuinely overlapping on R001) replace
 * the former R003 / P007+P008 / P031 / R013 anchors, none of which remained
 * safe after correction (R003 could not be verified as a real road; P007's
 * status was corrected to completed; P031's UII and the P031+P039 pair both
 * moved after R013's age correction).
 */
export type JudgeStepId =
  | 'overview'
  | 'road'
  | 'coordination'
  | 'projectImpact'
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
    id: 'road',
    order: 2,
    titleAr: 'R001 — موثوقية الطريق',
    descriptionAr: 'أدلة موثوقية طريق الملك سلمان وخطة إدارة الحركة.',
  },
  {
    id: 'coordination',
    order: 3,
    titleAr: 'P001 + P002 — فرصة التنسيق',
    descriptionAr: 'مراجعة النافذة الزمنية المشتركة بين المشروعين على الطريق نفسه.',
  },
  {
    id: 'projectImpact',
    order: 4,
    titleAr: 'P002 — أثر المشروع',
    descriptionAr: 'أثر مشروع استبدال خطوط المياه في النطاق البلدي والمرافق المتأثرة.',
  },
  {
    id: 'preExecution',
    order: 5,
    titleAr: 'تقييم ما قبل التنفيذ',
    descriptionAr: 'تقييم طريق الملك سلمان قبل بدء أي أعمال جديدة على المحور.',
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
  hasR001: boolean
  hasP001: boolean
  hasP002: boolean
  coordinationPairAvailable: boolean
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
  if (!input.hasR001) {
    reasons.push('حالة R001 (موثوقية الطريق) غير متاحة في النطاق الحالي.')
  }
  if (!input.hasP001 || !input.hasP002) {
    reasons.push('حالتا P001 و P002 غير متاحتين معًا في النطاق الحالي.')
  }
  if (!input.coordinationPairAvailable) {
    reasons.push('فرصة التنسيق بين P001 و P002 غير متاحة حاليًا.')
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
