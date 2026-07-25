import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  ApiError,
  fetchComplaints,
  fetchFacilities,
  fetchGeoOverview,
  fetchModelContext,
  fetchProjects,
  fetchRoadAdjacency,
  fetchRoads,
  fetchTraffic,
  fetchUiiAll,
  fetchUriAll,
} from '../lib/api'
import type {
  ComplaintResponse,
  FacilityResponse,
  GeoOverviewResponse,
  ModelContextResponse,
  ProjectResponse,
  RoadAdjacencyResponse,
  RoadResponse,
  TrafficRecordResponse,
  UIIResult,
  UOIPairResult,
  URIResult,
} from '../types/api'
import {
  createLayerAvailability,
  summarizeDataAvailability,
  type DataAvailability,
  type InitialDataLayer,
  type LayerAvailabilityMap,
  type LayerAvailabilityStatus,
} from '../types/dataAvailability'

export interface MapDataState {
  geo: GeoOverviewResponse | null
  uriByRoadId: Map<string, URIResult>
  uiiByProjectId: Map<string, UIIResult>
  projectsById: Map<string, ProjectResponse>
  facilitiesById: Map<string, FacilityResponse>
  roadsById: Map<string, RoadResponse>
  roadsAvailable: boolean
  uoiPairs: UOIPairResult[]
  uoiAvailable: boolean
  uoiLoading: boolean
  roadAdjacency: RoadAdjacencyResponse[]
  roadAdjacencyAvailable: boolean
  trafficByRoadId: Map<string, TrafficRecordResponse[]>
  trafficAvailable: boolean
  complaintsByRoadId: Map<string, ComplaintResponse[]>
  complaintsAvailable: boolean
  loading: boolean
  /** Geo overview in flight — map should key off this, not UOI. */
  geoLoading: boolean
  geoError: string | null
  errors: string[]
  availability: DataAvailability
  modelReferenceDate: string | null
  modelContext: ModelContextResponse | null
  modelContextError: string | null
  disclaimer: string | null
  reload: () => void
}

function errorMessage(error: unknown, label: string): string {
  if (error instanceof ApiError) {
    return `${label}: ${error.message}`
  }
  if (error instanceof Error) {
    return `${label}: ${error.message}`
  }
  return `${label}: request failed`
}

function appendError(errors: string[], message: string): string[] {
  return errors.includes(message) ? errors : [...errors, message]
}

export function useMapData(): MapDataState {
  const [geo, setGeo] = useState<GeoOverviewResponse | null>(null)
  const [uriByRoadId, setUriByRoadId] = useState<Map<string, URIResult>>(
    () => new Map(),
  )
  const [uiiByProjectId, setUiiByProjectId] = useState<Map<string, UIIResult>>(
    () => new Map(),
  )
  const [projectsById, setProjectsById] = useState<Map<string, ProjectResponse>>(
    () => new Map(),
  )
  const [facilitiesById, setFacilitiesById] = useState<Map<string, FacilityResponse>>(
    () => new Map(),
  )
  const [complaintsByRoadId, setComplaintsByRoadId] = useState<
    Map<string, ComplaintResponse[]>
  >(() => new Map())
  const [roadsById, setRoadsById] = useState<Map<string, RoadResponse>>(() => new Map())
  const [uoiPairs] = useState<UOIPairResult[]>([])
  const [uoiAvailable] = useState(false)
  const [uoiLoading] = useState(false)
  const [roadAdjacency, setRoadAdjacency] = useState<RoadAdjacencyResponse[]>([])
  const [trafficByRoadId, setTrafficByRoadId] = useState<Map<string, TrafficRecordResponse[]>>(
    () => new Map(),
  )
  const [loading, setLoading] = useState(true)
  const [geoLoading, setGeoLoading] = useState(true)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [modelReferenceDate, setModelReferenceDate] = useState<string | null>(null)
  const [modelContext, setModelContext] = useState<ModelContextResponse | null>(null)
  const [modelContextError, setModelContextError] = useState<string | null>(null)
  const [layerAvailability, setLayerAvailability] =
    useState<LayerAvailabilityMap>(() => createLayerAvailability())

  const load = useCallback(async () => {
    setLoading(true)
    setGeoLoading(true)
    setGeoError(null)
    setErrors([])
    setLayerAvailability(createLayerAvailability())

    const markLayer = (
      layer: InitialDataLayer,
      status: LayerAvailabilityStatus,
    ) => {
      setLayerAvailability((current) => ({ ...current, [layer]: status }))
    }

    let pending = 10

    const finishOne = () => {
      pending -= 1
      if (pending <= 0) {
        setLoading(false)
      }
    }

    void fetchGeoOverview()
      .then((result) => {
        setGeo(result)
        setGeoError(null)
        setGeoLoading(false)
        setLoading(false)
        markLayer('geo', 'available')
      })
      .catch((error: unknown) => {
        const message = errorMessage(error, 'البيانات المكانية')
        setGeoError(message)
        setGeoLoading(false)
        setErrors((prev) => appendError(prev, message))
        markLayer('geo', 'unavailable')
      })
      .finally(finishOne)

    void fetchUriAll()
      .then((result) => {
        setUriByRoadId(new Map(result.results.map((item) => [item.road_id, item])))
        markLayer('uri', 'available')
      })
      .catch((error: unknown) => {
        setErrors((prev) => appendError(prev, errorMessage(error, 'موثوقية الطرق')))
        markLayer('uri', 'unavailable')
      })
      .finally(finishOne)

    void fetchUiiAll()
      .then((result) => {
        setUiiByProjectId(
          new Map(result.results.map((item) => [item.project_id, item])),
        )
        markLayer('uii', 'available')
      })
      .catch((error: unknown) => {
        setErrors((prev) => appendError(prev, errorMessage(error, 'أثر المشاريع')))
        markLayer('uii', 'unavailable')
      })
      .finally(finishOne)

    void fetchProjects()
      .then((result) => {
        setProjectsById(new Map(result.map((item) => [item.project_id, item])))
        markLayer('projects', 'available')
      })
      .catch((error: unknown) => {
        setErrors((prev) => appendError(prev, errorMessage(error, 'Projects')))
        markLayer('projects', 'unavailable')
      })
      .finally(finishOne)

    void fetchFacilities()
      .then((result) => {
        setFacilitiesById(
          new Map(result.map((item) => [item.facility_id, item])),
        )
        markLayer('facilities', 'available')
      })
      .catch((error: unknown) => {
        setErrors((prev) => appendError(prev, errorMessage(error, 'Facilities')))
        markLayer('facilities', 'unavailable')
      })
      .finally(finishOne)

    void fetchComplaints()
      .then((result) => {
        const grouped = new Map<string, ComplaintResponse[]>()
        for (const complaint of result) {
          const list = grouped.get(complaint.road_id) ?? []
          list.push(complaint)
          grouped.set(complaint.road_id, list)
        }
        for (const list of grouped.values()) {
          list.sort((a, b) => b.date.localeCompare(a.date))
        }
        setComplaintsByRoadId(grouped)
        markLayer('complaints', 'available')
      })
      .catch((error: unknown) => {
        setErrors((prev) =>
          appendError(prev, errorMessage(error, 'Complaints')),
        )
        markLayer('complaints', 'unavailable')
      })
      .finally(finishOne)

    void fetchRoads()
      .then((result) => {
        setRoadsById(new Map(result.map((item) => [item.road_id, item])))
        markLayer('roads', 'available')
      })
      .catch((error: unknown) => {
        setErrors((prev) => appendError(prev, errorMessage(error, 'Roads')))
        markLayer('roads', 'unavailable')
      })
      .finally(finishOne)

    void fetchRoadAdjacency()
      .then((result) => {
        setRoadAdjacency(result)
        markLayer('roadAdjacency', 'available')
      })
      .catch((error: unknown) => {
        setErrors((prev) =>
          appendError(prev, errorMessage(error, 'Road adjacency')),
        )
        markLayer('roadAdjacency', 'unavailable')
      })
      .finally(finishOne)

    void fetchTraffic()
      .then((result) => {
        const grouped = new Map<string, TrafficRecordResponse[]>()
        for (const record of result) {
          const list = grouped.get(record.road_id) ?? []
          list.push(record)
          grouped.set(record.road_id, list)
        }
        setTrafficByRoadId(grouped)
        markLayer('traffic', 'available')
      })
      .catch((error: unknown) => {
        setErrors((prev) => appendError(prev, errorMessage(error, 'Traffic')))
        markLayer('traffic', 'unavailable')
      })
      .finally(finishOne)

    /* Folded into the same load cycle as every other layer so the retry
     * ("إعادة الاتصال") button also refetches it, with no separate initial
     * request racing this one. */
    void fetchModelContext()
      .then((context) => {
        setModelReferenceDate(context.reference_date)
        setModelContext(context)
        setModelContextError(null)
      })
      .catch((error: unknown) => {
        setModelReferenceDate(null)
        setModelContext(null)
        setModelContextError(errorMessage(error, 'سياق النموذج'))
      })
      .finally(finishOne)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const disclaimer =
    'هندسة مكانية متوافقة مع بيانات OpenStreetMap لأغراض النموذج، وليست بيانات GIS بلدية رسمية.'
  const availability = useMemo(
    () => summarizeDataAvailability(layerAvailability),
    [layerAvailability],
  )
  const complaintsAvailable = layerAvailability.complaints === 'available'
  const roadsAvailable = layerAvailability.roads === 'available'
  const roadAdjacencyAvailable = layerAvailability.roadAdjacency === 'available'
  const trafficAvailable = layerAvailability.traffic === 'available'

  return useMemo(
    () => ({
      geo,
      uriByRoadId,
      uiiByProjectId,
      projectsById,
      facilitiesById,
      roadsById,
      roadsAvailable,
      uoiPairs,
      uoiAvailable,
      uoiLoading,
      roadAdjacency,
      roadAdjacencyAvailable,
      trafficByRoadId,
      trafficAvailable,
      complaintsByRoadId,
      complaintsAvailable,
      loading,
      geoLoading,
      geoError,
      errors,
      availability,
      modelReferenceDate,
      modelContext,
      modelContextError,
      disclaimer,
      reload: load,
    }),
    [
      geo,
      uriByRoadId,
      uiiByProjectId,
      projectsById,
      facilitiesById,
      roadsById,
      roadsAvailable,
      uoiPairs,
      uoiAvailable,
      uoiLoading,
      roadAdjacency,
      roadAdjacencyAvailable,
      trafficByRoadId,
      trafficAvailable,
      complaintsByRoadId,
      complaintsAvailable,
      loading,
      geoLoading,
      geoError,
      errors,
      availability,
      modelReferenceDate,
      modelContext,
      modelContextError,
      disclaimer,
      load,
    ],
  )
}
