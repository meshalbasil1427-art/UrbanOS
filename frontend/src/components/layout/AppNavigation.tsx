import type { AppStep } from '../../lib/appSteps'
import { APP_STEPS } from '../../lib/appSteps'

interface AppNavigationProps {
  step: AppStep
  onNavigate: (step: AppStep) => void
}

export function AppNavigation({ step, onNavigate }: AppNavigationProps) {
  return (
    <nav
      className="flex flex-wrap gap-2"
      aria-label="مسار رحلة القرار البلدي"
    >
      {APP_STEPS.map(({ id, label }) => {
        const active = step === id
        return (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-current={active ? 'step' : undefined}
            className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${
              active
                ? 'bg-sky-600/25 text-sky-100 ring-1 ring-sky-500/40'
                : 'border border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        )
      })}
    </nav>
  )
}
