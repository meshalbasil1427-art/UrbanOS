interface SkeletonProps {
  variant?: 'block' | 'text' | 'circle'
  width?: string | number
  height?: string | number
  className?: string
}

/**
 * Loading placeholder that mirrors the shape of the content it stands in
 * for. Prefer composing several `Skeleton`s to match the final layout
 * over a single centered spinner.
 */
export function Skeleton({ variant = 'block', width, height, className }: SkeletonProps) {
  const variantClass = variant === 'text' ? ' rased-skeleton--text' : variant === 'circle' ? ' rased-skeleton--circle' : ''
  return (
    <span
      aria-hidden="true"
      className={`rased-skeleton${variantClass}${className ? ` ${className}` : ''}`}
      style={{
        width: width ?? (variant === 'circle' ? '2.5rem' : '100%'),
        height: height ?? (variant === 'circle' ? '2.5rem' : undefined),
        display: 'block',
      }}
    />
  )
}
