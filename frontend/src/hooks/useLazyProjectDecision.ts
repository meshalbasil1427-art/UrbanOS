import { useEffect, useState } from 'react'

import { fetchProjectDecision } from '../lib/api'
import type { ProjectDecisionInsight } from '../types/api'

export function useLazyProjectDecision(projectId: string | null) {
  const [decision, setDecision] = useState<ProjectDecisionInsight | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!projectId) {
      setDecision(null)
      setError(null)
      setLoading(false)
      return
    }

    let cancelled = false
    setDecision(null)
    setError(null)
    setLoading(true)

    void fetchProjectDecision(projectId)
      .then((result) => {
        if (!cancelled) setDecision(result)
      })
      .catch((fetchError: unknown) => {
        if (!cancelled) {
          const message =
            fetchError instanceof Error
              ? fetchError.message
              : 'تعذر تحميل إشارة المراجعة المرورية'
          setError(message)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [projectId])

  return { decision, loading, error }
}
