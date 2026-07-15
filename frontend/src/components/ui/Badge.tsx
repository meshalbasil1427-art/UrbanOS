import type { ReactNode } from 'react'

export type BadgeVariant = 'neutral' | 'accent' | 'project'

interface BadgeProps {
  variant?: BadgeVariant
  children: ReactNode
  className?: string
}

/** Small inline label for entity type / category — not for status. Use `StatusLabel` for status. */
export function Badge({ variant = 'neutral', children, className }: BadgeProps) {
  return (
    <span className={`rased-badge rased-badge--${variant}${className ? ` ${className}` : ''}`}>
      {children}
    </span>
  )
}
