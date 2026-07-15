import type { ReactNode } from 'react'

interface MetricBlockProps {
  label: string
  value: ReactNode
  hint?: ReactNode
  size?: 'sm' | 'lg'
  className?: string
}

/**
 * Large number + label + short human interpretation. The preferred way
 * to present a score in Rased — prefer this over a circular gauge unless
 * a gauge genuinely improves comprehension for a specific case.
 */
export function MetricBlock({ label, value, hint, size = 'lg', className }: MetricBlockProps) {
  return (
    <div className={`rased-metric${className ? ` ${className}` : ''}`}>
      <span className="rased-metric__label">{label}</span>
      <span className={`rased-metric__value rased-metric__value--${size}`}>{value}</span>
      {hint ? <span className="rased-metric__hint">{hint}</span> : null}
    </div>
  )
}
