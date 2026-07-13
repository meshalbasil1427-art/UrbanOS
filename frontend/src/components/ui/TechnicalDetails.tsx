import type { ReactNode } from 'react'

import { TECHNICAL_DETAILS_TITLE_AR } from '../../lib/mapCopy'

interface TechnicalDetailsProps {
  children: ReactNode
}

/** Collapsed-by-default secondary metadata (IDs, acronyms, raw keys). */
export function TechnicalDetails({ children }: TechnicalDetailsProps) {
  return (
    <details className="rounded-xl border border-[rgba(64,130,230,0.18)] bg-[rgba(4,9,20,0.45)] px-3 py-2">
      <summary className="cursor-pointer list-none text-xs font-semibold text-[var(--urban-text-muted)] marker:content-none [&::-webkit-details-marker]:hidden">
        {TECHNICAL_DETAILS_TITLE_AR}
      </summary>
      <div className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-[var(--urban-text-muted)]">
        {children}
      </div>
    </details>
  )
}
