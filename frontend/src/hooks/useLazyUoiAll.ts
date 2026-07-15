import { useEffect, useState } from 'react'

import { fetchUoiAll } from '../lib/api'
import type { UOIPairResult } from '../types/api'

/** Loads full UOI only when explicitly enabled by the caller (map workspace's global coordination metric, and the conflicts step). */
export function useLazyUoiAll(enabled: boolean): {
  pairs: UOIPairResult[]
  available: boolean
  loading: boolean
  error: string | null
} {
  const [pairs, setPairs] = useState<UOIPairResult[]>([])
  const [available, setAvailable] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled) return

    let cancelled = false
    setLoading(true)
    setError(null)

    void fetchUoiAll()
      .then((result) => {
        if (cancelled) return
        setPairs(result.results)
        setAvailable(true)
      })
      .catch((fetchError: unknown) => {
        if (cancelled) return
        setAvailable(false)
        setPairs([])
        setError(
          fetchError instanceof Error
            ? fetchError.message
            : 'تعذر تحميل فرص التنسيق.',
        )
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [enabled])

  return { pairs, available, loading, error }
}
