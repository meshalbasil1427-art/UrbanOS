import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { WelcomePage } from './WelcomePage'

describe('WelcomePage', () => {
  it('presents the RTL entry content and focuses the primary action', async () => {
    render(<WelcomePage onEnter={vi.fn()} />)

    expect(
      screen.getByRole('heading', {
        name: /راصد يحوّل بيانات الطرق والمشاريع/,
      }),
    ).toBeVisible()
    // Product-truth statement is present and unqualified.
    expect(
      screen.getByText(
        'راصد يدعم قرار المسؤول البلدي ولا يستبدل صاحب الصلاحية.',
      ),
    ).toBeVisible()
    // Exactly the three approved capabilities, no feature-card grid.
    expect(screen.getByText('تقييم موثوقية الطريق')).toBeVisible()
    expect(screen.getByText('قياس أثر المشروع')).toBeVisible()
    expect(screen.getByText('كشف فرص التنسيق')).toBeVisible()
    // Prototype status label, no production claim.
    expect(screen.getByText('نموذج تشغيلي قابل للاستعراض')).toBeVisible()

    const primary = screen.getByRole('button', {
      name: 'الدخول إلى مركز القرار البلدي',
    })
    expect(primary).toHaveFocus()
  })

  it('invokes onEnter from both entry actions', async () => {
    const onEnter = vi.fn()
    const user = userEvent.setup()
    render(<WelcomePage onEnter={onEnter} />)

    await user.click(
      screen.getByRole('button', { name: 'الدخول إلى مركز القرار البلدي' }),
    )
    await user.click(
      screen.getByRole('button', { name: 'استعراض النظرة العامة' }),
    )
    expect(onEnter).toHaveBeenCalledTimes(2)
  })
})
