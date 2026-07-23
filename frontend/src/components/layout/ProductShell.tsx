import type { ReactNode } from 'react'

import {
  MAP_MODEL_BADGE_UNTIL_AR,
  modelDataUntilBadgeAr,
} from '../../lib/displayLabels'
import { PRODUCT_STEPS } from '../../lib/productSteps'
import type { ProductStep } from '../../lib/productSteps'
import type { SystemAvailabilityStatus } from '../../types/dataAvailability'
import { AppRail } from './AppRail'
import { MobileTabBar } from './MobileTabBar'
import { RasedBrand } from './RasedBrand'

interface ProductShellProps {
  step: ProductStep
  apiAvailability: SystemAvailabilityStatus
  modelReferenceDate: string | null
  onNavigate: (step: ProductStep) => void
  /** Logo action — returns to the Operational Overview from internal pages. */
  onLogoClick?: () => void
  onRetryConnection?: () => void
  children: ReactNode
}

export function ProductShell({
  step,
  apiAvailability,
  modelReferenceDate,
  onNavigate,
  onLogoClick,
  onRetryConnection,
  children,
}: ProductShellProps) {
  const isCommand = step === 'map'
  const currentLabel = PRODUCT_STEPS.find(({ id }) => id === step)?.label ?? ''
  const connectivityLabel = {
    loading: 'جارٍ الاتصال',
    available: 'متصلة',
    partial: 'متصلة جزئيًا',
    unavailable: 'غير متصلة',
  }[apiAvailability]
  const fullyConnected = apiAvailability === 'available'
  const canRetry =
    apiAvailability === 'partial' || apiAvailability === 'unavailable'

  const modelBadge = modelReferenceDate
    ? modelDataUntilBadgeAr(modelReferenceDate)
    : MAP_MODEL_BADGE_UNTIL_AR

  return (
    <div className="rased-app-shell">
      <a className="rased-skip-link" href="#rased-main-content">انتقل إلى المحتوى الرئيسي</a>
      <AppRail step={step} onNavigate={onNavigate} />

      <div
        className={`rased-shell-main ${isCommand ? 'urban-shell--command' : 'urban-shell--scrollable'}`}
      >
        <header className="rased-topbar">
          <div className="rased-topbar__identity">
            {onLogoClick ? (
              <button
                type="button"
                className="rased-topbar__logo"
                onClick={onLogoClick}
                aria-label="راصد — العودة إلى النظرة العامة"
              >
                <RasedBrand />
              </button>
            ) : (
              <RasedBrand />
            )}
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
              className={`rased-connectivity${fullyConnected ? '' : ' rased-connectivity--offline'}`}
              role="status"
            >
              <span className="rased-connectivity__dot" aria-hidden="true" />
              {connectivityLabel}
            </span>
            {canRetry && onRetryConnection ? (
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
        <main id="rased-main-content" tabIndex={-1} className="min-h-0 flex-1">{children}</main>
      </div>

      <MobileTabBar step={step} onNavigate={onNavigate} />
    </div>
  )
}
