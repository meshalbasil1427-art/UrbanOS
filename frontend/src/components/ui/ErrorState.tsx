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
    <div className="rounded-xl border border-red-900/50 bg-red-950/20 px-4 py-3 shadow-sm">
      <p className="text-base font-semibold text-red-200">{title}</p>
      <ul className="mt-2 space-y-1">
        {messages.map((message) => (
          <li key={message} className="text-sm leading-relaxed text-red-300/90">
            {message}
          </li>
        ))}
      </ul>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg bg-red-900/80 px-4 py-2 text-sm font-medium text-red-100 transition hover:bg-red-800"
        >
          إعادة المحاولة
        </button>
      ) : null}
    </div>
  )
}
