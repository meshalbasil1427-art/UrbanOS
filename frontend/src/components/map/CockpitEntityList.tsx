import { useMemo } from 'react'

import {
  facilityNameLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
} from '../../lib/displayLabels'
import type {
  FacilityGeoResponse,
  MapSelection,
  ProjectGeoResponse,
  RoadGeoResponse,
} from '../../types/api'

const RESULT_LIMIT_PER_KIND = 8

interface CockpitEntityListProps {
  roads: RoadGeoResponse[]
  projects: ProjectGeoResponse[]
  facilities: FacilityGeoResponse[]
  query: string
  district: string
  selection: MapSelection | null
  onRoadSelect: (road: RoadGeoResponse) => void
  onProjectSelect: (project: ProjectGeoResponse) => void
  onFacilitySelect: (facility: FacilityGeoResponse) => void
}

const buttonClass =
  'flex w-full items-center justify-between gap-2 rounded-lg border border-[rgba(64,130,230,0.22)] bg-transparent px-2.5 py-2 text-right text-sm text-[var(--urban-text-muted)] transition hover:border-[rgba(71,167,255,0.45)]'
const activeButtonClass =
  'flex w-full items-center justify-between gap-2 rounded-lg border border-[rgba(75,212,255,0.55)] bg-[rgba(35,136,255,0.16)] px-2.5 py-2 text-right text-sm text-[var(--urban-text)] transition'

function includesQuery(values: Array<string | null | undefined>, query: string) {
  if (!query) return true
  return values.some((value) => value?.toLocaleLowerCase('ar').includes(query))
}

export function CockpitEntityList({
  roads,
  projects,
  facilities,
  query,
  district,
  selection,
  onRoadSelect,
  onProjectSelect,
  onFacilitySelect,
}: CockpitEntityListProps) {
  const groups = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('ar')
    const roadById = new Map(roads.map((road) => [road.road_id, road]))

    const roadResults = [...roads]
      .filter(
        (road) =>
          (!district || road.district === district) &&
          includesQuery(
            [road.road_id, road.road_name, roadNameLabelAr(road.road_name)],
            normalizedQuery,
          ),
      )
      .sort((a, b) =>
        roadNameLabelAr(a.road_name).localeCompare(
          roadNameLabelAr(b.road_name),
          'ar',
        ),
      )
      .slice(0, RESULT_LIMIT_PER_KIND)

    const projectResults = [...projects]
      .filter((project) => {
        const road = roadById.get(project.road_id)
        return (
          (!district || road?.district === district) &&
          includesQuery(
            [
              project.project_id,
              project.project_type,
              projectTypeLabelAr(project.project_type),
              roadNameLabelAr(road?.road_name),
            ],
            normalizedQuery,
          )
        )
      })
      .sort((a, b) => a.project_id.localeCompare(b.project_id))
      .slice(0, RESULT_LIMIT_PER_KIND)

    const facilityResults = [...facilities]
      .filter((facility) => {
        const road = roadById.get(facility.road_id)
        return (
          (!district || road?.district === district) &&
          includesQuery(
            [
              facility.facility_id,
              facility.facility_name,
              facilityNameLabelAr(facility.facility_name),
              roadNameLabelAr(road?.road_name),
            ],
            normalizedQuery,
          )
        )
      })
      .sort((a, b) =>
        facilityNameLabelAr(a.facility_name).localeCompare(
          facilityNameLabelAr(b.facility_name),
          'ar',
        ),
      )
      .slice(0, RESULT_LIMIT_PER_KIND)

    return { roadResults, projectResults, facilityResults }
  }, [district, facilities, projects, query, roads])

  const resultCount =
    groups.roadResults.length +
    groups.projectResults.length +
    groups.facilityResults.length

  if (resultCount === 0) {
    return (
      <p role="status" className="text-xs text-[var(--urban-text-muted)]">
        لا توجد نتائج مطابقة.
      </p>
    )
  }

  return (
    <div className="max-h-56 space-y-3 overflow-y-auto" aria-label="نتائج الكيانات">
      {groups.roadResults.length > 0 ? (
        <section aria-labelledby="cockpit-road-results">
          <h3
            id="cockpit-road-results"
            className="mb-1 text-[11px] font-semibold text-[var(--urban-text-muted)]"
          >
            الطرق
          </h3>
          <ul className="space-y-1">
            {groups.roadResults.map((road) => {
              const active =
                selection?.type === 'road' &&
                selection.road.road_id === road.road_id
              return (
                <li key={road.road_id}>
                  <button
                    type="button"
                    className={active ? activeButtonClass : buttonClass}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => onRoadSelect(road)}
                  >
                    <span>{roadNameLabelAr(road.road_name)}</span>
                    <span className="text-[10px] tabular-nums">{road.road_id}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      {groups.projectResults.length > 0 ? (
        <section aria-labelledby="cockpit-project-results">
          <h3
            id="cockpit-project-results"
            className="mb-1 text-[11px] font-semibold text-[var(--urban-text-muted)]"
          >
            المشاريع
          </h3>
          <ul className="space-y-1">
            {groups.projectResults.map((project) => {
              const active =
                selection?.type === 'project' &&
                selection.project.project_id === project.project_id
              return (
                <li key={project.project_id}>
                  <button
                    type="button"
                    className={active ? activeButtonClass : buttonClass}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => onProjectSelect(project)}
                  >
                    <span>{projectTypeLabelAr(project.project_type)}</span>
                    <span className="text-[10px] tabular-nums">
                      {project.project_id}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      {groups.facilityResults.length > 0 ? (
        <section aria-labelledby="cockpit-facility-results">
          <h3
            id="cockpit-facility-results"
            className="mb-1 text-[11px] font-semibold text-[var(--urban-text-muted)]"
          >
            المرافق
          </h3>
          <ul className="space-y-1">
            {groups.facilityResults.map((facility) => {
              const active =
                selection?.type === 'facility' &&
                selection.facility.facility_id === facility.facility_id
              return (
                <li key={facility.facility_id}>
                  <button
                    type="button"
                    className={active ? activeButtonClass : buttonClass}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => onFacilitySelect(facility)}
                  >
                    <span>{facilityNameLabelAr(facility.facility_name)}</span>
                    <span className="text-[10px] tabular-nums">
                      {facility.facility_id}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
