import type { ElementType, HTMLAttributes, ReactNode } from 'react'

export type SurfaceVariant = 'default' | 'canvas' | 'elevated' | 'overlay' | 'glass'

interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  variant?: SurfaceVariant
  as?: ElementType
  children: ReactNode
}

/** Elevation-aware container. Prefer this over ad hoc bordered divs. */
export function Surface({
  variant = 'default',
  as: Component = 'div',
  className,
  children,
  ...rest
}: SurfaceProps) {
  const variantClass = variant === 'default' ? '' : ` rased-surface--${variant}`
  return (
    <Component className={`rased-surface${variantClass}${className ? ` ${className}` : ''}`} {...rest}>
      {children}
    </Component>
  )
}
