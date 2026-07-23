import type {
  ComplaintResponse,
  FacilityResponse,
  GeoOverviewResponse,
  ModelContextResponse,
  ProjectDecisionInsight,
  ProjectResponse,
  RoadAdjacencyResponse,
  RoadDecisionInsight,
  RoadResponse,
  TrafficRecordResponse,
  UIIAllResponse,
  UOIAllResponse,
  UOICandidatesResponse,
  UOIPairResult,
  URIAllResponse,
} from '../types/api'

function resolveApiBaseUrl(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ?? ''
  const normalized = raw.replace(/\/$/, '')

  if (
    import.meta.env.PROD &&
    normalized &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(normalized)
  ) {
    throw new Error(
      'تعذر استخدام عنوان localhost لخدمة منصة راصد في بيئة الإنتاج.',
    )
  }

  return normalized
}

export const API_BASE_URL = resolveApiBaseUrl()

export class ApiError extends Error {
  status?: number
  path?: string

  constructor(message: string, status?: number, path?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.path = path
  }
}

function buildUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  if (import.meta.env.PROD && !API_BASE_URL) {
    throw new ApiError(
      'تعذر إعداد عنوان خدمة منصة راصد. عيّن VITE_API_BASE_URL في بيئة الإنتاج.',
      undefined,
      path,
    )
  }
  if (!API_BASE_URL) {
    // Development: Vite proxy forwards /api and /health to the local backend.
    return normalizedPath
  }
  return `${API_BASE_URL}${normalizedPath}`
}

export async function fetchJson<T>(path: string): Promise<T> {
  const url = buildUrl(path)
  let response: Response

  try {
    response = await fetch(url)
  } catch {
    throw new ApiError(
      'تعذر الاتصال بخدمة منصة راصد. تحقق من تشغيل الخدمة ثم أعد المحاولة.',
      undefined,
      path,
    )
  }

  if (!response.ok) {
    throw new ApiError(
      `تعذر تنفيذ الطلب عبر خدمة منصة راصد (${response.status}).`,
      response.status,
      path,
    )
  }

  return response.json() as Promise<T>
}

export function fetchGeoOverview(): Promise<GeoOverviewResponse> {
  return fetchJson<GeoOverviewResponse>('/api/geo/overview')
}

export function fetchUriAll(): Promise<URIAllResponse> {
  return fetchJson<URIAllResponse>('/api/uri/all')
}

export function fetchUiiAll(): Promise<UIIAllResponse> {
  return fetchJson<UIIAllResponse>('/api/uii/all')
}

export function fetchUoiAll(): Promise<UOIAllResponse> {
  return fetchJson<UOIAllResponse>('/api/uoi/all')
}

export function fetchUoiPair(
  projectIdA: string,
  projectIdB: string,
  signal?: AbortSignal,
): Promise<UOIPairResult> {
  const params = new URLSearchParams({
    project_a: projectIdA,
    project_b: projectIdB,
  })
  const path = `/api/uoi/pair?${params.toString()}`
  const url = buildUrl(path)
  return fetch(url, signal ? { signal } : undefined).then(async (response) => {
    if (!response.ok) {
      throw new ApiError(
        `تعذر تحميل دليل فرصة التنسيق (${response.status}).`,
        response.status,
        path,
      )
    }
    return response.json() as Promise<UOIPairResult>
  })
}

export function fetchUoiCandidates(
  projectId: string,
  topN = 5,
  signal?: AbortSignal,
): Promise<UOICandidatesResponse> {
  const path = `/api/uoi/project/${encodeURIComponent(projectId)}/candidates?top_n=${topN}`
  const url = buildUrl(path)
  return fetch(url, signal ? { signal } : undefined)
    .then(async (response) => {
      if (!response.ok) {
        throw new ApiError(
          `تعذر تنفيذ الطلب عبر خدمة منصة راصد (${response.status}).`,
          response.status,
          path,
        )
      }
      return response.json() as Promise<UOICandidatesResponse>
    })
    .catch((error: unknown) => {
      if (error instanceof ApiError) throw error
      if (error instanceof DOMException && error.name === 'AbortError') throw error
      throw new ApiError(
        'تعذر الاتصال بخدمة منصة راصد. تحقق من تشغيل الخدمة ثم أعد المحاولة.',
        undefined,
        path,
      )
    })
}

export function fetchProjects(): Promise<ProjectResponse[]> {
  return fetchJson<ProjectResponse[]>('/api/projects')
}

export function fetchComplaints(): Promise<ComplaintResponse[]> {
  return fetchJson<ComplaintResponse[]>('/api/complaints')
}

export function fetchRoads(): Promise<RoadResponse[]> {
  return fetchJson<RoadResponse[]>('/api/roads')
}

export function fetchRoadAdjacency(): Promise<RoadAdjacencyResponse[]> {
  return fetchJson<RoadAdjacencyResponse[]>('/api/road-adjacency')
}

export function fetchTraffic(): Promise<TrafficRecordResponse[]> {
  return fetchJson<TrafficRecordResponse[]>('/api/traffic')
}

export function fetchFacilities(): Promise<FacilityResponse[]> {
  return fetchJson<FacilityResponse[]>('/api/facilities')
}

export function fetchRoadDecision(roadId: string): Promise<RoadDecisionInsight> {
  return fetchJson<RoadDecisionInsight>(`/api/decision/road/${roadId}`)
}

export function fetchProjectDecision(
  projectId: string,
): Promise<ProjectDecisionInsight> {
  return fetchJson<ProjectDecisionInsight>(`/api/decision/project/${projectId}`)
}

export function fetchModelContext(): Promise<ModelContextResponse> {
  return fetchJson<ModelContextResponse>('/api/meta/model-context')
}
