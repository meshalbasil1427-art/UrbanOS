import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  parseCockpitUrl,
  serializeCockpitUrl,
  type CockpitBrowserHistoryState,
  type CockpitUrlState,
} from '../lib/cockpitUrlState'

function currentHref(): string {
  return `${window.location.pathname}${window.location.search}`
}

export interface CockpitNavigation {
  urlState: CockpitUrlState
  issues: string[]
  href: string
  navigate: (
    nextState: CockpitUrlState,
    options?: {
      replace?: boolean
      historyState?: CockpitBrowserHistoryState | null
    },
  ) => boolean
}

/**
 * The cockpit has one canonical route, so a full route tree would add bundle
 * weight without adding behavior. This adapter keeps the browser URL as the
 * shareable state store and subscribes only to Back/Forward (`popstate`).
 */
export function useCockpitNavigation(): CockpitNavigation {
  const [href, setHref] = useState(currentHref)

  useEffect(() => {
    const handlePopState = () => setHref(currentHref())
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const parsed = useMemo(() => parseCockpitUrl(href), [href])
  const canonicalHref = useMemo(
    () => serializeCockpitUrl(parsed.state),
    [parsed.state],
  )

  useEffect(() => {
    if (href === canonicalHref) return
    window.history.replaceState(window.history.state, '', canonicalHref)
    setHref(canonicalHref)
  }, [canonicalHref, href])

  const navigate = useCallback<CockpitNavigation['navigate']>(
    (nextState, options) => {
      const nextHref = serializeCockpitUrl(nextState)
      if (nextHref === currentHref()) return false

      if (options?.replace) {
        window.history.replaceState(
          options.historyState ?? window.history.state,
          '',
          nextHref,
        )
      } else {
        window.history.pushState(options?.historyState ?? null, '', nextHref)
      }
      setHref(nextHref)
      return true
    },
    [],
  )

  return {
    urlState: parsed.state,
    issues: parsed.issues,
    href: canonicalHref,
    navigate,
  }
}
