import { PriorityList } from '../panels/PriorityList'
import type {
  ProjectGeoResponse,
  ProjectResponse,
  RoadGeoResponse,
  UIIResult,
  URIResult,
} from '../../types/api'

interface PriorityViewProps {
  projects: ProjectGeoResponse[]
  roads: RoadGeoResponse[]
  uiiByProjectId: Map<string, UIIResult>
  uriByRoadId: Map<string, URIResult>
  projectsById: Map<string, ProjectResponse>
  onProjectSelect: (project: ProjectGeoResponse) => void
  onRoadSelect: (road: RoadGeoResponse) => void
}

export function PriorityView({
  projects,
  roads,
  uiiByProjectId,
  uriByRoadId,
  projectsById,
  onProjectSelect,
  onRoadSelect,
}: PriorityViewProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-50">أولويات المراجعة</h1>
        <p className="mt-2 text-base text-slate-400">
          اختر مشروعًا أو طريقًا لبدء تحليل القرار. هذه القائمة مرتّبة حسب مؤشرات
          UII و URI المحمّلة من النظام.
        </p>
      </div>

      <PriorityList
        projects={projects}
        roads={roads}
        uiiByProjectId={uiiByProjectId}
        uriByRoadId={uriByRoadId}
        projectsById={projectsById}
        onProjectSelect={onProjectSelect}
        onRoadSelect={onRoadSelect}
      />
    </div>
  )
}
