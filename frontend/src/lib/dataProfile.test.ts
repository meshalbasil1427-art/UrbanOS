import { describe, expect, it } from 'vitest'

import { expectedDataProfile, profileMismatchMessageAr } from './dataProfile'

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
