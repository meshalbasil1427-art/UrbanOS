import { PLACEHOLDER_COPY } from '../../lib/productSteps'
import type { ProductStep } from '../../lib/productSteps'
import { PROTOTYPE_DISCLAIMER_AR } from '../../lib/displayLabels'

interface StagePlaceholderViewProps {
  step: Exclude<ProductStep, 'overview'>
}

export function StagePlaceholderView({ step }: StagePlaceholderViewProps) {
  const copy = PLACEHOLDER_COPY[step]

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center md:px-6">
      <h1 className="text-2xl font-bold text-slate-50">{copy.title}</h1>
      <p className="mt-4 text-base leading-relaxed text-slate-400">{copy.body}</p>
      <p className="mt-8 rounded-xl border border-dashed border-slate-700 bg-slate-900/30 px-4 py-3 text-sm text-slate-500">
        هذه المرحلة قيد البناء — سيتم تفعيلها في مراحل منصة راصد التالية.
      </p>
      <p className="mt-6 text-xs text-slate-600">{PROTOTYPE_DISCLAIMER_AR}</p>
    </div>
  )
}
