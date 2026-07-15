import { PRODUCT_STEPS } from '../../lib/productSteps'
import type { ProductStep } from '../../lib/productSteps'
import { NAV_ICONS } from './NavIcons'

interface MobileTabBarProps {
  step: ProductStep
  onNavigate: (step: ProductStep) => void
}

/**
 * Fixed bottom tab bar — mobile only (hidden at >=768px via CSS). Mirrors
 * the same five destinations as `AppRail` so navigation is deliberate on
 * small screens instead of relying on a horizontal scroller.
 */
export function MobileTabBar({ step, onNavigate }: MobileTabBarProps) {
  return (
    <nav aria-label="مسار منصة راصد" className="rased-tabbar">
      {PRODUCT_STEPS.map(({ id, label }) => {
        const active = step === id
        const Icon = NAV_ICONS[id]
        return (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-current={active ? 'page' : undefined}
            className={`rased-tabbar__item ${active ? 'is-active' : ''}`}
          >
            <Icon className="rased-tabbar__icon" />
            <span className="rased-tabbar__label">{label}</span>
          </button>
        )
      })}
    </nav>
  )
}
