import { PRODUCT_STEPS } from '../../lib/productSteps'
import type { ProductStep } from '../../lib/productSteps'
import { NAV_ICONS } from './NavIcons'

interface AppRailProps {
  step: ProductStep
  onNavigate: (step: ProductStep) => void
}

/**
 * Persistent vertical navigation rail — desktop and tablet. Replaces the
 * horizontal nav-pill row that used to live inline in the top bar, so the
 * five product sections read as one operating interface with a stable
 * navigation spine instead of independent pages reached via a floating
 * pill row.
 */
export function AppRail({ step, onNavigate }: AppRailProps) {
  return (
    <nav aria-label="مسار منصة راصد" className="rased-rail">
      <ul className="rased-rail__list">
        {PRODUCT_STEPS.map(({ id, label }) => {
          const active = step === id
          const Icon = NAV_ICONS[id]
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={active ? 'page' : undefined}
                title={label}
                className={`rased-rail__item ${active ? 'is-active' : ''}`}
              >
                <Icon className="rased-rail__icon" />
                <span className="rased-rail__label">{label}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
