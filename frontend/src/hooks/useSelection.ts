import { useCallback, useState } from 'react'

import { fetchProjectDecision, fetchRoadDecision } from '../lib/api'
import type {
  MapSelection,
  ProjectDecisionInsight,
  RoadDecisionInsight,
} from '../types/api'

export interface SelectionState {
  selection: MapSelection | null
  decision: RoadDecisionInsight | ProjectDecisionInsight | null
  decisionLoading: boolean
  decisionError: string | null
  select: (item: MapSelection) => void
  clearSelection: () => void
}

export function useSelection(): SelectionState {
  const [selection, setSelection] = useState<MapSelection | null>(null)
  const [decision, setDecision] = useState<
    RoadDecisionInsight | ProjectDecisionInsight | null
  >(null)
  const [decisionLoading, setDecisionLoading] = useState(false)
  const [decisionError, setDecisionError] = useState<string | null>(null)

  const select = useCallback((item: MapSelection) => {
    setSelection(item)
    setDecision(null)
    setDecisionError(null)

    if (item.type !== 'road' && item.type !== 'project') {
      return
    }

    setDecisionLoading(true)
    const fetchPromise =
      item.type === 'road'
        ? fetchRoadDecision(item.road.road_id)
        : fetchProjectDecision(item.project.project_id)

    void fetchPromise
      .then((result) => {
        setDecision(result)
      })
      .catch((error: unknown) => {
        const message =
          error instanceof Error
            ? error.message
            : 'تعذر تحميل تنبيهات القرار'
        setDecisionError(message)
      })
      .finally(() => {
        setDecisionLoading(false)
      })
  }, [])

  const clearSelection = useCallback(() => {
    setSelection(null)
    setDecision(null)
    setDecisionError(null)
    setDecisionLoading(false)
  }, [])

  return {
    selection,
    decision,
    decisionLoading,
    decisionError,
    select,
    clearSelection,
  }
}
