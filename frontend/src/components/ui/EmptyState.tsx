import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  description?: string
  icon?: ReactNode
  action?: ReactNode
  className?: string
}

/**
 * Deliberate empty/no-data state. Icon should be restrained and
 * geometric/map-related if used at all — never a childish illustration.
 */
export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  return (
    <div className={`rased-empty-state${className ? ` ${className}` : ''}`}>
      {icon ? <span className="rased-empty-state__icon" aria-hidden="true">{icon}</span> : null}
      <p className="rased-empty-state__title">{title}</p>
      {description ? <p className="rased-empty-state__description">{description}</p> : null}
      {action ? <div>{action}</div> : null}
    </div>
  )
}
