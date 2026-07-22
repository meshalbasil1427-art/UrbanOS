import { useCallback, useEffect, useRef, useState } from 'react'

import {
  clearTomTomEvidenceCache,
  fetchAlternativeRoutes,
  fetchLiveTraffic,
  fetchNearbyIncidents,
} from '../lib/tomTomClient'
import { isTomTomConfigured } from '../lib/tomTomConfig'
import type { RoadGeoResponse } from '../types/api'
import type { TomTomEvidenceState } from '../types/tomTom'

const EMPTY_STATE: TomTomEvidenceState = {
  status: 'idle',
  traffic: null,
  incidents: [],
  routes: [],
  error: null,
  refreshedAt: null,
}

export function useTomTomEvidence(road: RoadGeoResponse | null): {
  evidence: TomTomEvidenceState
  refresh: () => void
} {
  const [evidence, setEvidence] = useState<TomTomEvidenceState>(EMPTY_STATE)
  const [refreshToken, setRefreshToken] = useState(0)
  const requestIdRef = useRef(0)

  const refresh = useCallback(() => {
    if (road) clearTomTomEvidenceCache(road.road_id)
    setRefreshToken((value) => value + 1)
  }, [road])

  useEffect(() => {
    if (!road || !isTomTomConfigured()) {
      setEvidence(EMPTY_STATE)
      return
    }
    const requestId = ++requestIdRef.current
    setEvidence((current) => ({
      ...current,
      status: current.traffic ? 'stale' : 'loading',
      error: null,
    }))

    void Promise.allSettled([
      fetchLiveTraffic(road),
      fetchNearbyIncidents(road),
      fetchAlternativeRoutes(road),
    ]).then(([trafficResult, incidentResult, routeResult]) => {
      if (requestId !== requestIdRef.current) return
      const traffic = trafficResult.status === 'fulfilled' ? trafficResult.value : null
      const incidents = incidentResult.status === 'fulfilled' ? incidentResult.value : []
      const routes = routeResult.status === 'fulfilled' ? routeResult.value : []
      const failures = [trafficResult, incidentResult, routeResult].filter(
        (result) => result.status === 'rejected',
      ).length
      setEvidence({
        status: traffic ? 'fresh' : 'error',
        traffic,
        incidents,
        routes,
        error: failures > 0
          ? traffic
            ? 'تعذر تحديث بعض أدلة TomTom؛ بقيت الأدلة المتاحة ظاهرة.'
            : 'تعذر تحميل الدليل المروري الحي حاليًا.'
          : null,
        refreshedAt: traffic?.observedAt ?? new Date().toISOString(),
      })
    })
  }, [road, refreshToken])

  useEffect(() => {
    if (!evidence.refreshedAt || evidence.status !== 'fresh') return
    const elapsed = Date.now() - new Date(evidence.refreshedAt).getTime()
    const timeout = window.setTimeout(() => {
      setEvidence((current) => current.status === 'fresh' ? { ...current, status: 'stale' } : current)
    }, Math.max(0, 60_000 - elapsed))
    return () => window.clearTimeout(timeout)
  }, [evidence.refreshedAt, evidence.status])

  return { evidence, refresh }
}
