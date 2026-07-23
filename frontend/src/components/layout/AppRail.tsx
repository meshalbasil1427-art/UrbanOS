import { useState } from 'react'

import { PRODUCT_STEPS } from '../../lib/productSteps'
import type { ProductStep } from '../../lib/productSteps'
import { NAV_ICONS } from './NavIcons'
import { RiyadhSkyline } from './RiyadhSkyline'

interface AppRailProps {
  step: ProductStep
  onNavigate: (step: ProductStep) => void
}

const RAIL_EXPANDED_KEY = 'rased.rail.expanded'

/**
 * Persistent vertical navigation rail — desktop and tablet. Deliberately
 * expandable (labels beside icons) or collapsed (icon + tooltip only);
 * the choice persists locally so returning users keep their preference.
 */
export function AppRail({ step, onNavigate }: AppRailProps) {
  const [expanded, setExpanded] = useState(() => {
    try {
      return window.localStorage.getItem(RAIL_EXPANDED_KEY) === '1'
    } catch {
      return false
    }
  })

  const toggleExpanded = () => {
    setExpanded((value) => {
      const next = !value
      try {
        window.localStorage.setItem(RAIL_EXPANDED_KEY, next ? '1' : '0')
      } catch {
        /* localStorage unavailable — preference simply won't persist. */
      }
      return next
    })
  }

  return (
    <nav
      aria-label="مسار منصة راصد"
      className={`rased-rail${expanded ? ' rased-rail--expanded' : ''}`}
    >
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
                title={expanded ? undefined : label}
                className={`rased-rail__item ${active ? 'is-active' : ''}`}
              >
                <span className="rased-rail__active-bar" aria-hidden="true" />
                <Icon className="rased-rail__icon" />
                <span className="rased-rail__label">{label}</span>
              </button>
            </li>
          )
        })}
      </ul>

      {expanded ? (
        <div className="rased-rail__identity" aria-hidden="true">
          <RiyadhSkyline className="rased-rail__skyline" />
        </div>
      ) : null}

      <button
        type="button"
        className="rased-rail__toggle"
        onClick={toggleExpanded}
        aria-expanded={expanded}
        title={expanded ? 'طيّ القائمة' : 'توسيع القائمة'}
      >
        <svg width={16} height={16} viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d={expanded ? 'M10 4l-4 4 4 4' : 'M6 4l4 4-4 4'}
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="rased-rail__toggle-label">
          {expanded ? 'طيّ القائمة' : 'توسيع القائمة'}
        </span>
      </button>
    </nav>
  )
}
