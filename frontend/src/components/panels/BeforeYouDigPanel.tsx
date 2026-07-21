import { useEffect, useRef } from 'react'

import {
  MAP_BEFORE_YOU_DIG_CTA_AR,
  MAP_BEFORE_YOU_DIG_NEED_ROAD_AR,
  MAP_BEFORE_YOU_DIG_NEXT_AR,
  MAP_BEFORE_YOU_DIG_NEXT_HINT_AR,
  MAP_BEFORE_YOU_DIG_READ_ONLY_AR,
  facilityNameLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
} from '../../lib/displayLabels'
import {
  AFFECTED_FACILITIES_TITLE_AR,
  BYD_DISABLED_STEP_HINT_AR,
  BYD_NEXT_STEP_EXPLAIN_AR,
  COORDINATE_TOGETHER_TITLE_AR,
  INDEX_UOI_TECHNICAL_AR,
  INDEX_URI_TECHNICAL_AR,
  PROJECTS_ON_ROAD_TITLE_AR,
  ROAD_RELIABILITY_LABEL_AR,
  ROAD_STATUS_TITLE_AR,
  coordinationOpportunityTitleAr,
  formatCoordinationDegreeAr,
  formatRoadReliabilityCompactAr,
  resolveProjectDisplayName,
} from '../../lib/mapCopy'
import { TechnicalDetails } from '../ui/TechnicalDetails'
import type {
  FacilityGeoResponse,
  ProjectGeoResponse,
  ProjectResponse,
  RoadDecisionInsight,
  RoadGeoResponse,
  UOIPairResult,
  URIResult,
} from '../../types/api'

interface BeforeYouDigPanelProps {
  open: boolean
  onClose: () => void
  selectedRoad: RoadGeoResponse | null
  uri: URIResult | null
  roadDecision: RoadDecisionInsight | null
  relatedProjects: ProjectGeoResponse[]
  relatedFacilities: FacilityGeoResponse[]
  strongOpportunities: UOIPairResult[]
  projectsById: Map<string, ProjectResponse>
  uoiLoading: boolean
  uoiAvailable: boolean
}

export function BeforeYouDigPanel({
  open,
  onClose,
  selectedRoad,
  uri,
  roadDecision: _roadDecision,
  relatedProjects,
  relatedFacilities,
  strongOpportunities,
  projectsById,
  uoiLoading,
  uoiAvailable,
}: BeforeYouDigPanelProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    closeButtonRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (previouslyFocused?.isConnected) previouslyFocused.focus()
    }
  }, [open])

  if (!open) return null

  const projectLookup = new Map<string, { project_type?: string | null }>()
  for (const project of relatedProjects) {
    projectLookup.set(project.project_id, project)
  }
  for (const [id, project] of projectsById) {
    if (!projectLookup.has(id)) projectLookup.set(id, project)
  }

  const topOpportunity = strongOpportunities[0]

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-[rgba(4,9,20,0.72)] p-3 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="before-you-dig-title"
        aria-describedby="before-you-dig-read-only"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[rgba(64,130,230,0.35)] bg-[linear-gradient(180deg,#0b1830,#07101f)] shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
      >
        <header className="flex items-start justify-between gap-3 border-b border-[rgba(64,130,230,0.28)] px-4 py-3">
          <div>
            <p className="text-xs font-semibold text-[var(--urban-cyan)]">
              مدخل التحضير
            </p>
            <h2
              id="before-you-dig-title"
              className="mt-1 text-xl font-bold text-[var(--urban-text)]"
            >
              {MAP_BEFORE_YOU_DIG_CTA_AR}
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[rgba(64,130,230,0.35)] px-3 py-1.5 text-sm text-[var(--urban-text-muted)] hover:text-[var(--urban-text)]"
          >
            إغلاق
          </button>
        </header>

        <div className="space-y-4 px-4 py-4">
          <p
            id="before-you-dig-read-only"
            className="rounded-xl border border-[rgba(64,130,230,0.28)] bg-[rgba(8,21,43,0.65)] px-3 py-3 text-sm leading-relaxed text-[var(--urban-text-muted)]"
          >
            {MAP_BEFORE_YOU_DIG_READ_ONLY_AR}
          </p>

          {!selectedRoad ? (
            <div className="rounded-xl border border-[rgba(255,179,71,0.35)] bg-[rgba(255,179,71,0.08)] px-4 py-3 text-sm leading-relaxed text-[var(--urban-text)]">
              {MAP_BEFORE_YOU_DIG_NEED_ROAD_AR}
            </div>
          ) : (
            <>
              <section className="space-y-1">
                <p className="text-sm font-semibold text-[var(--urban-text-muted)]">
                  الطريق المختار
                </p>
                <p className="text-lg font-bold text-[var(--urban-text)]">
                  {roadNameLabelAr(selectedRoad.road_name)}
                </p>
              </section>

              <section className="space-y-1">
                <p className="text-sm font-semibold text-[var(--urban-text-muted)]">
                  {ROAD_STATUS_TITLE_AR}
                </p>
                <p className="text-sm text-[var(--urban-text-muted)]">
                  {ROAD_RELIABILITY_LABEL_AR}
                </p>
                <p className="text-sm font-semibold text-[var(--urban-text)]">
                  {formatRoadReliabilityCompactAr(uri?.final_score)}
                </p>
              </section>

              <section>
                <p className="text-sm font-semibold text-[var(--urban-text-muted)]">
                  {PROJECTS_ON_ROAD_TITLE_AR}
                </p>
                <ul className="mt-2 space-y-1.5">
                  {relatedProjects.length === 0 ? (
                    <li className="text-sm text-[var(--urban-text-muted)]">
                      لا توجد مشاريع قائمة على هذا الطريق.
                    </li>
                  ) : (
                    relatedProjects.map((project) => (
                      <li
                        key={project.project_id}
                        className="rounded-lg border border-[rgba(64,130,230,0.28)] bg-[rgba(8,21,43,0.65)] px-3 py-2 text-sm text-[var(--urban-text)]"
                      >
                        {projectTypeLabelAr(project.project_type)}
                      </li>
                    ))
                  )}
                </ul>
              </section>

              <section>
                <p className="text-sm font-semibold text-[var(--urban-text-muted)]">
                  {AFFECTED_FACILITIES_TITLE_AR}
                </p>
                <ul className="mt-2 space-y-1.5">
                  {relatedFacilities.length === 0 ? (
                    <li className="text-sm text-[var(--urban-text-muted)]">
                      لا توجد مرافق متأثرة في النطاق الحالي.
                    </li>
                  ) : (
                    relatedFacilities.map((facility) => (
                      <li
                        key={facility.facility_id}
                        className="rounded-lg border border-[rgba(64,130,230,0.28)] bg-[rgba(8,21,43,0.65)] px-3 py-2 text-sm text-[var(--urban-text)]"
                      >
                        {facilityNameLabelAr(facility.facility_name)}
                      </li>
                    ))
                  )}
                </ul>
              </section>

              <section>
                <p className="text-sm font-semibold text-[var(--urban-text-muted)]">
                  {COORDINATE_TOGETHER_TITLE_AR}
                </p>
                {uoiLoading ? (
                  <p className="mt-2 text-sm text-[var(--urban-text-muted)]">
                    جاري تحميل معلومات التنسيق…
                  </p>
                ) : !uoiAvailable || !topOpportunity ? (
                  <p className="mt-2 text-sm text-[var(--urban-text-muted)]">
                    لا توجد فرص تنسيق مرتفعة مرتجعة لهذا الطريق حاليًا.
                  </p>
                ) : (
                  <div className="mt-2 rounded-lg border border-[rgba(75,212,255,0.3)] bg-[rgba(35,136,255,0.1)] px-3 py-2">
                    <p className="text-sm font-medium text-[var(--urban-text)]">
                      {coordinationOpportunityTitleAr(
                        resolveProjectDisplayName(
                          topOpportunity.project_id_a,
                          projectLookup,
                        ),
                        resolveProjectDisplayName(
                          topOpportunity.project_id_b,
                          projectLookup,
                        ),
                      )}
                    </p>
                    <p className="mt-1 text-sm text-[var(--urban-cyan)]">
                      {formatCoordinationDegreeAr(
                        topOpportunity.final_score,
                        topOpportunity.band,
                      )}
                    </p>
                  </div>
                )}
              </section>

              <p className="rounded-xl border border-[rgba(64,130,230,0.28)] bg-[rgba(8,21,43,0.65)] px-3 py-3 text-sm leading-relaxed text-[var(--urban-text-muted)]">
                {BYD_NEXT_STEP_EXPLAIN_AR}
              </p>

              <TechnicalDetails>
                <p>المرجع الداخلي للطريق: {selectedRoad.road_id}</p>
                {relatedProjects.map((project) => (
                  <p key={project.project_id}>
                    المرجع الداخلي للمشروع (
                    {projectTypeLabelAr(project.project_type)}): {project.project_id}
                  </p>
                ))}
                <p>{INDEX_URI_TECHNICAL_AR}</p>
                <p>{INDEX_UOI_TECHNICAL_AR}</p>
              </TechnicalDetails>
            </>
          )}

          <div className="border-t border-[rgba(64,130,230,0.28)] pt-4">
            <button
              type="button"
              disabled
              title={BYD_DISABLED_STEP_HINT_AR}
              className="urban-cta"
            >
              {MAP_BEFORE_YOU_DIG_NEXT_AR}
            </button>
            <p className="mt-2 text-center text-[11px] text-[var(--urban-text-muted)]">
              {MAP_BEFORE_YOU_DIG_NEXT_HINT_AR}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
