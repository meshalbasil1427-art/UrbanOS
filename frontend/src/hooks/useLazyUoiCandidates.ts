import { useEffect, useState } from 'react'

import { fetchUoiCandidates } from '../lib/api'
import type { UOIPairResult } from '../types/api'

/** Shared "strong opportunity" definition — reused by the map workspace's
 *  global coordination metric so both surfaces agree on what "strong" means. */
export const STRONG_BANDS = new Set(['Strong', 'Critical'])

/** Session cache of candidate lists by project_id. */
const candidatesCache = new Map<string, UOIPairResult[]>()

function pairKey(pair: UOIPairResult): string {
  return [pair.project_id_a, pair.project_id_b].sort().join('|')
}

/**
 * Lazy UOI candidates for one or more projects (never called on bare map load).
 * Uses /api/uoi/project/{id}/candidates?top_n=… — not /api/uoi/all.
 */
export function useLazyUoiCandidates(
  projectIds: string[] | null,
  topN = 5,
): {
  pairs: UOIPairResult[]
  strongPairs: UOIPairResult[]
  loading: boolean
  error: string | null
  available: boolean
} {
  const idsKey = projectIds && projectIds.length > 0 ? [...projectIds].sort().join(',') : ''
  const [pairs, setPairs] = useState<UOIPairResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [available, setAvailable] = useState(false)

  useEffect(() => {
    if (!idsKey) {
      setPairs([])
      setLoading(false)
      setError(null)
      setAvailable(false)
      return
    }

    const ids = idsKey.split(',')
    const missing = ids.filter((id) => !candidatesCache.has(id))

    if (missing.length === 0) {
      const merged = mergePairs(ids.flatMap((id) => candidatesCache.get(id) ?? []))
      setPairs(merged)
      setAvailable(true)
      setLoading(false)
      setError(null)
      return
    }

    const controller = new AbortController()
    const token = idsKey
    setLoading(true)
    setError(null)

    void Promise.all(
      missing.map((projectId) =>
        fetchUoiCandidates(projectId, topN, controller.signal).then((result) => {
          candidatesCache.set(projectId, result.candidates)
          return result.candidates
        }),
      ),
    )
      .then(() => {
        if (controller.signal.aborted) return
        if (token !== idsKey) return
        const merged = mergePairs(ids.flatMap((id) => candidatesCache.get(id) ?? []))
        setPairs(merged)
        setAvailable(true)
      })
      .catch((fetchError: unknown) => {
        if (controller.signal.aborted) return
        if (token !== idsKey) return
        const message =
          fetchError instanceof Error
            ? fetchError.message
            : 'تعذر تحميل تفاصيل القرار. أعد المحاولة.'
        setError(message)
        setAvailable(false)
        setPairs([])
      })
      .finally(() => {
        if (!controller.signal.aborted && token === idsKey) {
          setLoading(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [idsKey, topN])

  const strongPairs = pairs.filter((pair) => STRONG_BANDS.has(pair.band))

  return { pairs, strongPairs, loading, error, available }
}

function mergePairs(items: UOIPairResult[]): UOIPairResult[] {
  const byKey = new Map<string, UOIPairResult>()
  for (const pair of items) {
    const key = pairKey(pair)
    const existing = byKey.get(key)
    if (!existing || pair.final_score > existing.final_score) {
      byKey.set(key, pair)
    }
  }
  return [...byKey.values()].sort((a, b) => b.final_score - a.final_score)
}
