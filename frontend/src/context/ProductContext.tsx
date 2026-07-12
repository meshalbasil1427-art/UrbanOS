import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import type { MapSelection, ProjectGeoResponse, RoadGeoResponse } from '../types/api'

interface ProductContextValue {
  selectedRoadId: string | null
  selectedProjectId: string | null
  selectRoad: (roadId: string | null) => void
  selectProject: (projectId: string | null) => void
}

const ProductContext = createContext<ProductContextValue | null>(null)

export function ProductContextProvider({ children }: { children: ReactNode }) {
  const [selectedRoadId, setSelectedRoadId] = useState<string | null>(null)
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)

  const selectRoad = useCallback((roadId: string | null) => {
    setSelectedRoadId(roadId)
  }, [])

  const selectProject = useCallback((projectId: string | null) => {
    setSelectedProjectId(projectId)
  }, [])

  const value = useMemo(
    () => ({
      selectedRoadId,
      selectedProjectId,
      selectRoad,
      selectProject,
    }),
    [selectedRoadId, selectedProjectId, selectRoad, selectProject],
  )

  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>
}

export function useProductContext(): ProductContextValue {
  const context = useContext(ProductContext)
  if (!context) {
    throw new Error('useProductContext must be used within ProductContextProvider')
  }
  return context
}

export function resolveMapSelection(input: {
  selectedRoadId: string | null
  selectedProjectId: string | null
  roads: RoadGeoResponse[]
  projects: ProjectGeoResponse[]
}): MapSelection | null {
  if (input.selectedProjectId) {
    const project = input.projects.find(
      (item) => item.project_id === input.selectedProjectId,
    )
    if (project) return { type: 'project', project }
  }

  if (input.selectedRoadId) {
    const road = input.roads.find((item) => item.road_id === input.selectedRoadId)
    if (road) return { type: 'road', road }
  }

  return null
}

export function pickDefaultRoadId(roads: RoadGeoResponse[]): string | null {
  return roads[0]?.road_id ?? null
}

export function pickDefaultProjectId(
  projects: ProjectGeoResponse[],
  uiiScores: Map<string, { final_score: number }>,
): string | null {
  if (projects.length === 0) return null

  const sorted = [...projects].sort((a, b) => {
    const scoreA = uiiScores.get(a.project_id)?.final_score ?? -1
    const scoreB = uiiScores.get(b.project_id)?.final_score ?? -1
    if (scoreB !== scoreA) return scoreB - scoreA
    return a.project_id.localeCompare(b.project_id)
  })

  return sorted[0]?.project_id ?? null
}
