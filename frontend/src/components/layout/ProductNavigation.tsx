import type { ProductStep } from '../../lib/productSteps'
import { PRODUCT_STEPS } from '../../lib/productSteps'

interface ProductNavigationProps {
  step: ProductStep
  onNavigate: (step: ProductStep) => void
}

export function ProductNavigation({ step, onNavigate }: ProductNavigationProps) {
  return (
    <nav aria-label="مسار منصة راصد" className="urban-nav">
      {PRODUCT_STEPS.map(({ id, label }) => {
        const active = step === id
        return (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-current={active ? 'page' : undefined}
            className={`urban-nav-btn ${active ? 'is-active' : ''}`}
          >
            {label}
          </button>
        )
      })}
    </nav>
  )
}
