import { useEffect, useMemo, useState } from 'react'

import { fetchUoiPair } from '../lib/api'
import type { UOIPairResult } from '../types/api'

const pairCache = new Map<string, UOIPairResult>()

function canonicalPair(ids: readonly [string, string] | null): [string, string] | null {
  return ids ? ([...ids].sort() as [string, string]) : null
}

export function useLazyUoiPair(projectIds: readonly [string, string] | null): {
  pairs: UOIPairResult[]
  available: boolean
  loading: boolean
  error: string | null
} {
  const pair = useMemo(() => canonicalPair(projectIds), [projectIds])
  const key = pair?.join('|') ?? ''
  const [result, setResult] = useState<UOIPairResult | null>(() =>
    key ? pairCache.get(key) ?? null : null,
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!pair || !key) {
      setResult(null)
      setLoading(false)
      setError(null)
      return
    }
    const cached = pairCache.get(key)
    if (cached) {
      setResult(cached)
      setLoading(false)
      setError(null)
      return
    }

    const controller = new AbortController()
    setLoading(true)
    setError(null)
    void fetchUoiPair(pair[0], pair[1], controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return
        pairCache.set(key, response)
        setResult(response)
      })
      .catch((fetchError: unknown) => {
        if (controller.signal.aborted) return
        setError(
          fetchError instanceof Error
            ? fetchError.message
            : 'تعذر تحميل دليل فرصة التنسيق.',
        )
        setResult(null)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [key, pair])

  return {
    pairs: result ? [result] : [],
    available: Boolean(result),
    loading,
    error,
  }
}
