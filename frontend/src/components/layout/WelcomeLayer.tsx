import { useEffect, useRef } from 'react'

import { Button } from '../ui/Button'

interface WelcomeLayerProps {
  onDismiss: () => void
}

/**
 * Restrained first-visit layer over the live map — never a separate route,
 * never a blocking marketing page. Dismisses on primary/secondary action,
 * Escape, or backdrop click, and never reappears once dismissed (see
 * `useWelcomeLayer`).
 */
export function WelcomeLayer({ onDismiss }: WelcomeLayerProps) {
  const primaryRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    primaryRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onDismiss])

  return (
    <div
      className="welcome-layer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-layer-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss()
      }}
    >
      <div className="welcome-layer__panel">
        <p id="welcome-layer-title" className="welcome-layer__title rased-text-display-xl">
          كل ما يحدث على الطريق…
          <br />
          في سياق قرار واحد.
        </p>
        <p className="welcome-layer__body">
          تربط راصد الطرق والمشاريع والمرافق والبلاغات، وتكشف التعارضات وفرص التنسيق قبل
          تنفيذ الأعمال.
        </p>
        <div className="welcome-layer__actions">
          <Button ref={primaryRef} variant="primary" size="lg" onClick={onDismiss}>
            استكشف الخريطة
          </Button>
          <Button variant="tertiary" size="lg" onClick={onDismiss}>
            ابحث عن طريق
          </Button>
        </div>
      </div>
    </div>
  )
}
