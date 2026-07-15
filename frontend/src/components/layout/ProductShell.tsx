import type { ReactNode } from 'react'

import { fetchModelContext } from '../../lib/api'
import {
  MAP_MODEL_BADGE_UNTIL_AR,
  modelDataUntilBadgeAr,
} from '../../lib/displayLabels'
import { PRODUCT_STEPS } from '../../lib/productSteps'
import type { ProductStep } from '../../lib/productSteps'
import { AppRail } from './AppRail'
import { MobileTabBar } from './MobileTabBar'
import { RasedBrand } from './RasedBrand'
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
  const currentLabel = PRODUCT_STEPS.find(({ id }) => id === step)?.label ?? ''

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
    <div className="rased-app-shell">
      <AppRail step={step} onNavigate={onNavigate} />

      <div
        className={`rased-shell-main ${isCommand ? 'urban-shell--command' : 'urban-shell--scrollable'}`}
      >
        <header className="rased-topbar">
          <div className="rased-topbar__identity">
            <RasedBrand />
            <span className="rased-topbar__divider" aria-hidden="true" />
            <span className="rased-topbar__section">{currentLabel}</span>
          </div>
          <div className="rased-topbar__status">
            <span className="urban-chip">الرياض</span>
            <span className="urban-chip" title="بيانات نموذجية موثقة المصدر">
              بيانات نموذجية موثقة المصدر
            </span>
            <span className="urban-chip urban-chip--live" title={modelBadge}>
              {modelBadge}
            </span>
            {!apiConnected ? (
              <span className="urban-chip urban-chip--danger">
                الخدمة غير متصلة
              </span>
            ) : null}
          </div>
        </header>
        <main className="min-h-0 flex-1">{children}</main>
      </div>

      <MobileTabBar step={step} onNavigate={onNavigate} />
    </div>
  )
}
