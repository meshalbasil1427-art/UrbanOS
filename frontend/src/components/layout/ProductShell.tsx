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
  onRetryConnection?: () => void
  children: ReactNode
}

export function ProductShell({
  step,
  apiConnected,
  onNavigate,
  onRetryConnection,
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
            <span className="rased-topbar__descriptor">ذكاء القرار الحضري</span>
            <span className="rased-topbar__divider" aria-hidden="true" />
            <span className="rased-topbar__section">{currentLabel}</span>
          </div>

          <button
            type="button"
            className="rased-topbar__search"
            onClick={() => onNavigate('map')}
            aria-label="ابحث عن طريق أو مشروع أو مرفق"
          >
            <svg
              width={16}
              height={16}
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className="rased-topbar__search-icon"
            >
              <circle cx="8.6" cy="8.6" r="5.6" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M17 17l-3.8-3.8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <span className="rased-topbar__search-placeholder">
              ابحث عن طريق أو مشروع أو مرفق
            </span>
            <span className="rased-topbar__search-shortcut" aria-hidden="true">
              Ctrl K
            </span>
          </button>

          <div className="rased-topbar__status">
            <span className="rased-topbar__meta" title={modelBadge}>
              {modelBadge}
            </span>
            <span
              className={`rased-connectivity${apiConnected ? '' : ' rased-connectivity--offline'}`}
              role="status"
            >
              <span className="rased-connectivity__dot" aria-hidden="true" />
              {apiConnected ? 'متصلة' : 'غير متصلة'}
            </span>
            {!apiConnected && onRetryConnection ? (
              <button
                type="button"
                className="rased-connectivity__retry"
                onClick={onRetryConnection}
              >
                إعادة الاتصال
              </button>
            ) : null}
          </div>
        </header>
        <main className="min-h-0 flex-1">{children}</main>
      </div>

      <MobileTabBar step={step} onNavigate={onNavigate} />
    </div>
  )
}
