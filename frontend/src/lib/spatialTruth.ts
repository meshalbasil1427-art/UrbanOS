import { roadGeometryPaths } from './geoGeometry'
import type { RoadGeoResponse } from '../types/api'

export interface RoadGeometryAssessment {
  renderable: boolean
  vertexCount: number
  reasonAr: string
}

export function assessRoadGeometry(road: RoadGeoResponse): RoadGeometryAssessment {
  const vertexCount = roadGeometryPaths(road.geometry).reduce(
    (total, path) => total + path.length,
    0,
  )
  const sourceAligned =
    road.metadata.source_type === 'openstreetmap' &&
    road.metadata.accuracy_level === 'source_aligned'
  const renderable = sourceAligned && vertexCount >= 2
  return {
    renderable,
    vertexCount,
    reasonAr: renderable
      ? 'هندسة طريق متوافقة مع المصدر لأغراض النموذج.'
      : 'مسار الطريق التفصيلي غير متاح بمستوى موثوق للعرض؛ أُخفي الخط التقريبي وتبقى نقاط المشاريع والمرافق معلّمة بوصفها تقريبية.',
  }
}

export function renderableRoads(roads: RoadGeoResponse[]): RoadGeoResponse[] {
  return roads.filter((road) => assessRoadGeometry(road).renderable)
}
