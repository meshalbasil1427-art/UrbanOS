import type { ReactNode } from 'react'

export type StatusTone = 'stable' | 'review' | 'critical' | 'info'

interface StatusLabelProps {
  status: StatusTone
  children: ReactNode
  className?: string
}

/**
 * Semantic status communicator. Color is never the only signal — each
 * tone also has a distinct marker shape (circle / square / diamond) so
 * meaning survives for color-vision-deficient users.
 */
export function StatusLabel({ status, children, className }: StatusLabelProps) {
  return (
    <span
      className={`rased-status-label rased-status-label--${status}${className ? ` ${className}` : ''}`}
    >
      <span className="rased-status-label__dot" aria-hidden="true" />
      {children}
    </span>
  )
}
