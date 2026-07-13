import type { ProductStep } from '../../lib/productSteps'
import { PRODUCT_STEPS } from '../../lib/productSteps'

interface ProductNavigationProps {
  step: ProductStep
  onNavigate: (step: ProductStep) => void
}

export function ProductNavigation({ step, onNavigate }: ProductNavigationProps) {
  const activeIndex = PRODUCT_STEPS.findIndex((item) => item.id === step)

  return (
    <nav aria-label="مسار منصة راصد" className="space-y-3">
      <ol className="hidden items-center gap-1 md:flex">
        {PRODUCT_STEPS.map(({ id, label }, index) => {
          const active = step === id
          const completed = activeIndex > index
          return (
            <li key={id} className="flex items-center">
              <button
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={active ? 'step' : undefined}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-sky-600/25 text-sky-100 ring-1 ring-sky-500/40'
                    : completed
                      ? 'text-slate-300 hover:bg-slate-800/60'
                      : 'text-slate-500 hover:bg-slate-900/60 hover:text-slate-300'
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    active
                      ? 'bg-sky-500 text-white'
                      : completed
                        ? 'bg-slate-700 text-slate-200'
                        : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {index + 1}
                </span>
                <span>{label}</span>
              </button>
              {index < PRODUCT_STEPS.length - 1 ? (
                <span className="mx-1 text-slate-700" aria-hidden="true">
                  ·
                </span>
              ) : null}
            </li>
          )
        })}
      </ol>

      <div className="flex flex-wrap gap-2 md:hidden">
        {PRODUCT_STEPS.map(({ id, label }, index) => {
          const active = step === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={active ? 'page' : undefined}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                active
                  ? 'bg-sky-600/25 text-sky-100 ring-1 ring-sky-500/40'
                  : 'border border-slate-800 bg-slate-900/60 text-slate-400'
              }`}
            >
              {index + 1}. {label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
