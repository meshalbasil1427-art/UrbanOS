import { useMemo, useState } from 'react'

import { uiiBandLabelAr, uriBandLabelAr, unavailableLabel } from '../../lib/displayLabels'
import { uiiBandBadgeStyle, uriBandBadgeStyle } from '../../lib/mapStyles'
import type {
  ProjectGeoResponse,
  ProjectResponse,
  RoadGeoResponse,
  UIIResult,
  URIResult,
} from '../../types/api'

interface PriorityListProps {
  projects: ProjectGeoResponse[]
  roads: RoadGeoResponse[]
  uiiByProjectId: Map<string, UIIResult>
  uriByRoadId: Map<string, URIResult>
  projectsById: Map<string, ProjectResponse>
  onProjectSelect: (project: ProjectGeoResponse) => void
  onRoadSelect: (road: RoadGeoResponse) => void
}

type Tab = 'projects' | 'roads'

export function PriorityList({
  projects,
  roads,
  uiiByProjectId,
  uriByRoadId,
  projectsById,
  onProjectSelect,
  onRoadSelect,
}: PriorityListProps) {
  const [tab, setTab] = useState<Tab>('projects')

  const topProjects = useMemo(() => {
    return projects
      .map((project) => ({
        project,
        uii: uiiByProjectId.get(project.project_id),
        operational: projectsById.get(project.project_id),
      }))
      .filter((item) => item.uii !== undefined)
      .sort((a, b) => b.uii!.final_score - a.uii!.final_score)
      .slice(0, 5)
  }, [projects, uiiByProjectId, projectsById])

  const weakestRoads = useMemo(() => {
    return roads
      .map((road) => ({
        road,
        uri: uriByRoadId.get(road.road_id),
      }))
      .filter((item) => item.uri !== undefined)
      .sort((a, b) => a.uri!.final_score - b.uri!.final_score)
      .slice(0, 5)
  }, [roads, uriByRoadId])

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#0a1220]/95">
      <div className="flex gap-2 border-b border-slate-800/80 p-3">
        <button
          type="button"
          onClick={() => setTab('projects')}
          className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
            tab === 'projects'
              ? 'bg-sky-600/25 text-sky-100 ring-1 ring-sky-500/40'
              : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
          }`}
        >
          مشاريع عالية الأثر
        </button>
        <button
          type="button"
          onClick={() => setTab('roads')}
          className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
            tab === 'roads'
              ? 'bg-amber-600/20 text-amber-100 ring-1 ring-amber-500/35'
              : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
          }`}
        >
          طرق تحتاج متابعة
        </button>
      </div>

      <div className="space-y-3 p-4">
        {tab === 'projects' ? (
          topProjects.length === 0 ? (
            <p className="text-sm text-slate-500">لا توجد مشاريع بمؤشر UII متاح.</p>
          ) : (
            topProjects.map(({ project, uii, operational }) => (
              <button
                key={project.project_id}
                type="button"
                onClick={() => onProjectSelect(project)}
                className="w-full rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-right transition hover:border-sky-600/40 hover:bg-sky-950/20"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm text-slate-500">
                    رقم المشروع: {project.project_id}
                  </span>
                  <span
                    className="shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold text-white"
                    style={uii ? uiiBandBadgeStyle(uii.band) : undefined}
                  >
                    UII {uii?.final_score ?? unavailableLabel()} ·{' '}
                    {uiiBandLabelAr(uii?.band)}
                  </span>
                </div>
                <p className="mt-2 text-lg font-semibold text-slate-100">
                  نوع المشروع: {project.project_type ?? unavailableLabel()}
                </p>
                <dl className="mt-3 space-y-1 text-sm text-slate-400">
                  {operational?.agency ? (
                    <div className="flex justify-between gap-2">
                      <dt>الجهة</dt>
                      <dd className="text-slate-300">{operational.agency}</dd>
                    </div>
                  ) : null}
                  {project.status ? (
                    <div className="flex justify-between gap-2">
                      <dt>الحالة</dt>
                      <dd className="text-slate-300">{project.status}</dd>
                    </div>
                  ) : null}
                  {project.priority ? (
                    <div className="flex justify-between gap-2">
                      <dt>الأولوية</dt>
                      <dd className="text-slate-300">{project.priority}</dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between gap-2">
                    <dt>الطريق المرتبط</dt>
                    <dd className="text-slate-300">{project.road_id}</dd>
                  </div>
                </dl>
              </button>
            ))
          )
        ) : weakestRoads.length === 0 ? (
          <p className="text-sm text-slate-500">لا توجد طرق بمؤشر URI متاح.</p>
        ) : (
          weakestRoads.map(({ road, uri }) => (
            <button
              key={road.road_id}
              type="button"
              onClick={() => onRoadSelect(road)}
              className="w-full rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-right transition hover:border-amber-600/35 hover:bg-amber-950/15"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-semibold text-slate-100">
                  {road.road_name ?? road.road_id}
                </span>
                <span
                  className="shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold text-white"
                  style={uri ? uriBandBadgeStyle(uri.band) : undefined}
                >
                  URI {uri?.final_score ?? unavailableLabel()} ·{' '}
                  {uriBandLabelAr(uri?.band)}
                </span>
              </div>
              <dl className="mt-3 space-y-1 text-sm text-slate-400">
                {road.district ? (
                  <div className="flex justify-between gap-2">
                    <dt>الحي</dt>
                    <dd className="text-slate-300">{road.district}</dd>
                  </div>
                ) : null}
                {road.road_type ? (
                  <div className="flex justify-between gap-2">
                    <dt>نوع الطريق</dt>
                    <dd className="text-slate-300">{road.road_type}</dd>
                  </div>
                ) : null}
              </dl>
            </button>
          ))
        )}
      </div>
    </div>
  )
}
