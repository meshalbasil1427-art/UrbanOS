import { Button } from './Button'

interface ErrorStateProps {
  title?: string
  messages: string[]
  onRetry?: () => void
}

export function ErrorState({
  title = 'تعذر الاتصال بخدمة منصة راصد',
  messages,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-xl border px-4 py-3 shadow-sm"
      style={{
        borderColor: 'rgba(255, 91, 104, 0.35)',
        background: 'rgba(255, 91, 104, 0.08)',
      }}
    >
      <p className="text-base font-semibold" style={{ color: 'var(--rased-status-critical)' }}>
        {title}
      </p>
      <ul className="mt-2 space-y-1">
        {messages.map((message) => (
          <li
            key={message}
            className="text-sm leading-relaxed"
            style={{ color: 'var(--rased-text-secondary)' }}
          >
            {message}
          </li>
        ))}
      </ul>
      {onRetry ? (
        <Button variant="danger" size="sm" onClick={onRetry} className="mt-3">
          إعادة المحاولة
        </Button>
      ) : null}
    </div>
  )
}
