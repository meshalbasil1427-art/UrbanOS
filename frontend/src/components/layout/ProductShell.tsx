import type { ReactNode } from 'react'

import { fetchModelContext } from '../../lib/api'
import {
  MAP_MODEL_BADGE_UNTIL_AR,
  modelDataUntilBadgeAr,
} from '../../lib/displayLabels'
import type { ProductStep } from '../../lib/productSteps'
import { ProductNavigation } from './ProductNavigation'
import { useEffect, useState } from 'react'

interface ProductShellProps {
  step: ProductStep
  apiConnected: boolean
  onNavigate: (step: ProductStep) => void
  children: ReactNode
}

export function ProductShell({
  step,
  apiConnected,
  onNavigate,
  children,
}: ProductShellProps) {
  const [referenceDate, setReferenceDate] = useState<string | null>(null)
  const isCommand = step === 'map'

  useEffect(() => {
    let cancelled = false
    void fetchModelContext()
      .then((context) => {
        if (!cancelled) setReferenceDate(context.reference_date)
      })
      .catch(() => {
        if (!cancelled) setReferenceDate(null)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const modelBadge = referenceDate
    ? modelDataUntilBadgeAr(referenceDate)
    : MAP_MODEL_BADGE_UNTIL_AR

  return (
    <div
      className={`urban-shell ${isCommand ? 'urban-shell--command' : 'urban-shell--scrollable'}`}
    >
      <header className="urban-header">
        <div className="flex min-w-0 items-center gap-3">
          <span className="urban-brand">
            <img
              src="/brand/rased-logo.png"
              alt="منصة راصد"
              className="urban-brand-logo"
              width={140}
              height={48}
              decoding="async"
            />
          </span>
          <ProductNavigation step={step} onNavigate={onNavigate} />
        </div>
        <div className="urban-header__meta flex shrink-0 flex-wrap items-center justify-end gap-2">
          <span className="urban-chip">الرياض</span>
          <span className="urban-chip" title="بيانات نموذجية موثقة المصدر">
            بيانات نموذجية موثقة المصدر
          </span>
          <span className="urban-chip urban-chip--live" title={modelBadge}>
            {modelBadge}
          </span>
          {!apiConnected ? (
            <span className="urban-chip" style={{ color: 'var(--urban-danger)' }}>
              الخدمة غير متصلة
            </span>
          ) : null}
        </div>
      </header>
      <main className="min-h-0 flex-1">{children}</main>
    </div>
  )
}
