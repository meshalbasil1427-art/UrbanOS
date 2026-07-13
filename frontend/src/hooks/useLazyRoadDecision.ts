import { useEffect, useState } from 'react'

import { fetchRoadDecision } from '../lib/api'
import type { RoadDecisionInsight } from '../types/api'

/** Session cache — avoids refetch when returning to a previously selected road. */
const roadDecisionCache = new Map<string, RoadDecisionInsight>()

export function getCachedRoadDecision(
  roadId: string,
): RoadDecisionInsight | null {
  return roadDecisionCache.get(roadId) ?? null
}

/**
 * Lazy road decision for the currently selected road only.
 * Does not fetch on map load. Caches by road_id for the session.
 */
export function useLazyRoadDecision(roadId: string | null) {
  const [decision, setDecision] = useState<RoadDecisionInsight | null>(() =>
    roadId ? (roadDecisionCache.get(roadId) ?? null) : null,
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!roadId) {
      setDecision(null)
      setError(null)
      setLoading(false)
      return
    }

    const cached = roadDecisionCache.get(roadId)
    if (cached) {
      setDecision(cached)
      setError(null)
      setLoading(false)
      return
    }

    let cancelled = false
    setDecision(null)
    setError(null)
    setLoading(true)

    void fetchRoadDecision(roadId)
      .then((result) => {
        if (cancelled) return
        roadDecisionCache.set(roadId, result)
        setDecision(result)
      })
      .catch((fetchError: unknown) => {
        if (cancelled) return
        const message =
          fetchError instanceof Error
            ? fetchError.message
            : 'تعذر تحميل تفاصيل القرار. أعد المحاولة.'
        setError(message)
        setDecision(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [roadId])

  return { decision, loading, error }
}
