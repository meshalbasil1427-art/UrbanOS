import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { WelcomeLayer } from './WelcomeLayer'

function Harness() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        إظهار الترحيب
      </button>
      {open ? <WelcomeLayer onDismiss={() => setOpen(false)} /> : null}
    </>
  )
}

describe('WelcomeLayer keyboard safety', () => {
  it('has named modal semantics, receives focus, closes with Escape, and restores focus', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const launch = screen.getByRole('button', { name: 'إظهار الترحيب' })
    await user.click(launch)

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAccessibleDescription()
    const primary = screen.getByRole('button', { name: 'استكشف الخريطة' })
    expect(primary).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(launch).toHaveFocus()
  })

  it('keeps both conventional actions keyboard reachable', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'إظهار الترحيب' }))

    expect(screen.getByRole('button', { name: 'استكشف الخريطة' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'ابحث عن طريق' })).toHaveFocus()
  })
})
