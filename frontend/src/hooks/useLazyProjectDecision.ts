import { useEffect, useState } from 'react'

import { fetchProjectDecision } from '../lib/api'
import type { ProjectDecisionInsight } from '../types/api'

const projectDecisionCache = new Map<string, ProjectDecisionInsight>()

export function useLazyProjectDecision(projectId: string | null) {
  const [decision, setDecision] = useState<ProjectDecisionInsight | null>(() =>
    projectId ? (projectDecisionCache.get(projectId) ?? null) : null,
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!projectId) {
      setDecision(null)
      setError(null)
      setLoading(false)
      return
    }

    const cached = projectDecisionCache.get(projectId)
    if (cached) {
      setDecision(cached)
      setError(null)
      setLoading(false)
      return
    }

    const controller = new AbortController()
    const token = projectId
    setDecision(null)
    setError(null)
    setLoading(true)

    void fetchProjectDecision(projectId)
      .then((result) => {
        if (controller.signal.aborted || token !== projectId) return
        projectDecisionCache.set(projectId, result)
        setDecision(result)
      })
      .catch((fetchError: unknown) => {
        if (controller.signal.aborted || token !== projectId) return
        const message =
          fetchError instanceof Error
            ? fetchError.message
            : 'تعذر تحميل تفاصيل القرار. أعد المحاولة.'
        setError(message)
        setDecision(null)
      })
      .finally(() => {
        if (!controller.signal.aborted && token === projectId) {
          setLoading(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [projectId])

  return { decision, loading, error }
}
