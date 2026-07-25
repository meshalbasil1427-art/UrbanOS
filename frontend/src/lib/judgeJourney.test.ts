import { describe, expect, it } from 'vitest'

import {
  JUDGE_JOURNEY_STEPS,
  JUDGE_JOURNEY_STEP_COUNT,
  evaluateJudgePreflight,
  judgeStepLabelAr,
  type JudgePreflightInput,
} from './judgeJourney'

const fullyAvailable: JudgePreflightInput = {
  apiConnected: true,
  runtimeProfile: 'extended_demo',
  profileMismatch: false,
  hasR003: true,
  hasP007: true,
  hasP008: true,
  coordinationPairAvailable: true,
  hasP031: true,
  hasR013: true,
}

describe('judge journey preflight', () => {
  it('passes only when every demo-truth condition holds', () => {
    const result = evaluateJudgePreflight(fullyAvailable)
    expect(result.ok).toBe(true)
    expect(result.reasonsAr).toHaveLength(0)
  })

  it('blocks the tour and explains why when the backend is not connected', () => {
    const result = evaluateJudgePreflight({ ...fullyAvailable, apiConnected: false })
    expect(result.ok).toBe(false)
    expect(result.reasonsAr.some((reason) => reason.includes('الاتصال'))).toBe(true)
  })

  it('blocks the tour on a profile mismatch even if everything else is available', () => {
    const result = evaluateJudgePreflight({ ...fullyAvailable, profileMismatch: true })
    expect(result.ok).toBe(false)
    expect(result.reasonsAr.some((reason) => reason.includes('نطاق'))).toBe(true)
  })

  it('blocks the extended tour under the baseline profile (P031/R013 unavailable)', () => {
    const result = evaluateJudgePreflight({
      ...fullyAvailable,
      runtimeProfile: 'baseline',
      hasP031: false,
      hasR013: false,
    })
    expect(result.ok).toBe(false)
    expect(result.reasonsAr).toHaveLength(2)
    expect(result.reasonsAr[0]).toContain('P031')
    expect(result.reasonsAr[1]).toContain('R013')
  })

  it('blocks the tour when the coordination pair cannot be confirmed even if both projects exist', () => {
    const result = evaluateJudgePreflight({ ...fullyAvailable, coordinationPairAvailable: false })
    expect(result.ok).toBe(false)
    expect(result.reasonsAr.some((reason) => reason.includes('تنسيق'))).toBe(true)
  })
})

describe('judge journey step config', () => {
  it('defines the six-step extended journey in order', () => {
    expect(JUDGE_JOURNEY_STEP_COUNT).toBe(6)
    expect(JUDGE_JOURNEY_STEPS.map((step) => step.id)).toEqual([
      'overview',
      'r003',
      'coordination',
      'p031',
      'preExecution',
      'closing',
    ])
    JUDGE_JOURNEY_STEPS.forEach((step, index) => expect(step.order).toBe(index + 1))
  })

  it('labels steps as "الخطوة X من Y"', () => {
    expect(judgeStepLabelAr(0)).toBe('الخطوة 1 من 6')
    expect(judgeStepLabelAr(5)).toBe('الخطوة 6 من 6')
  })
})
