import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  icon: ReactNode
  /** Required — icon-only controls must always announce their purpose. */
  'aria-label': string
  size?: 'sm' | 'md'
  pressed?: boolean
}

/**
 * Icon-only control. Always ≥44px hit target at the default size to meet
 * the minimum touch-target requirement, even where the visual icon is
 * smaller (the icon is centered inside the full-size hit area).
 */
export function IconButton({
  icon,
  size = 'md',
  pressed,
  className,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={`rased-icon-btn${size === 'sm' ? ' rased-icon-btn--sm' : ''}${className ? ` ${className}` : ''}`}
      {...rest}
    >
      {icon}
    </button>
  )
}
