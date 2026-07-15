interface DividerProps {
  orientation?: 'horizontal' | 'vertical'
  className?: string
}

export function Divider({ orientation = 'horizontal', className }: DividerProps) {
  return (
    <hr
      role="separator"
      aria-orientation={orientation}
      className={`rased-divider rased-divider--${orientation}${className ? ` ${className}` : ''}`}
    />
  )
}
