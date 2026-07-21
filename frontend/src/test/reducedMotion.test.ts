import { describe, expect, it } from 'vitest'

import motionCss from '../styles/motion.css?raw'

describe('motion accessibility contract', () => {
  it('retains a reduced-motion override for animated UI', () => {
    expect(motionCss).toContain('@media (prefers-reduced-motion: reduce)')
    expect(motionCss).toContain('animation-duration: 0.01ms')
    expect(motionCss).toContain('transition-duration: 0.01ms')
  })
})
