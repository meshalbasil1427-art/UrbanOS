interface LoadingStateProps {
  message?: string
}

export function LoadingState({
  message = 'جاري تحميل بيانات الخريطة والمؤشرات...',
}: LoadingStateProps) {
  return (
    <div
      className="flex h-full min-h-[240px] flex-col items-center justify-center gap-4"
      style={{ background: 'var(--rased-bg-canvas)', color: 'var(--rased-text-secondary)' }}
      role="status"
      aria-live="polite"
    >
      <div className="relative h-10 w-10">
        <div
          className="absolute inset-0 rounded-full border-2"
          style={{ borderColor: 'var(--rased-border-default)' }}
        />
        <div
          className="absolute inset-0 animate-spin rounded-full border-2 border-transparent"
          style={{ borderTopColor: 'var(--rased-accent-primary)' }}
        />
      </div>
      <p className="text-base font-medium">{message}</p>
    </div>
  )
}
