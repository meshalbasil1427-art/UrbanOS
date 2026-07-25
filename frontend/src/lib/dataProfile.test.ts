import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  expectedDataProfile,
  isExtendedDemoRuntime,
  profileMismatchMessageAr,
  rasedCoverageLabelAr,
} from './dataProfile'

describe('profileMismatchMessageAr', () => {
  it('returns null when the runtime profile is not yet known', () => {
    expect(profileMismatchMessageAr(null)).toBeNull()
  })

  it('returns null when the runtime profile matches the build expectation', () => {
    expect(profileMismatchMessageAr(expectedDataProfile)).toBeNull()
  })

  it('returns a clear Arabic warning when the profiles disagree', () => {
    const otherProfile = expectedDataProfile === 'baseline' ? 'extended_demo' : 'baseline'
    const message = profileMismatchMessageAr(otherProfile)
    expect(message).not.toBeNull()
    expect(message).toContain('تعارض')
    expect(message).toContain('وضع العرض')
  })
})

describe('coverage badge truth is runtime-only, never the build expectation', () => {
  it('does not claim the extended badge under a baseline runtime (default test build is baseline)', () => {
    expect(isExtendedDemoRuntime('baseline')).toBe(false)
    expect(rasedCoverageLabelAr('baseline')).not.toContain('موسع')
  })

  it('claims the extended badge only under an extended_demo runtime', () => {
    expect(isExtendedDemoRuntime('extended_demo')).toBe(true)
    expect(rasedCoverageLabelAr('extended_demo')).toContain('موسع')
  })

  it('does not claim the extended badge while the runtime profile is unknown', () => {
    expect(isExtendedDemoRuntime(null)).toBe(false)
    expect(rasedCoverageLabelAr(null)).not.toContain('موسع')
  })
})

describe('mismatch vs. badge truth when the build expects extended_demo', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('warns on a baseline runtime and still keeps the badge honest (no extended claim)', async () => {
    vi.resetModules()
    vi.stubEnv('VITE_RASED_DATA_PROFILE', 'extended_demo')
    const mod = await import('./dataProfile')

    expect(mod.expectedDataProfile).toBe('extended_demo')
    const message = mod.profileMismatchMessageAr('baseline')
    expect(message).not.toBeNull()
    expect(message).toContain('تعارض')

    // The build expected extended_demo, but the runtime is actually
    // baseline — the badge must follow the runtime, not the expectation.
    expect(mod.isExtendedDemoRuntime('baseline')).toBe(false)
    expect(mod.rasedCoverageLabelAr('baseline')).not.toContain('موسع')
  })

  it('shows no mismatch and the extended badge once the runtime actually is extended_demo', async () => {
    vi.resetModules()
    vi.stubEnv('VITE_RASED_DATA_PROFILE', 'extended_demo')
    const mod = await import('./dataProfile')

    expect(mod.profileMismatchMessageAr('extended_demo')).toBeNull()
    expect(mod.isExtendedDemoRuntime('extended_demo')).toBe(true)
    expect(mod.rasedCoverageLabelAr('extended_demo')).toContain('موسع')
  })
})
