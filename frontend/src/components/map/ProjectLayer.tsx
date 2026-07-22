import { AdvancedMarker } from '@vis.gl/react-google-maps'

import {
  projectStatusLabelAr,
  projectTypeLabelAr,
} from '../../lib/displayLabels'
import { projectTooltipAr } from '../../lib/mapCopy'
import { isSevereUiiBand } from '../../lib/mapStyles'
import type { ProjectGeoResponse, UIIResult } from '../../types/api'

interface ProjectLayerProps {
  projects: ProjectGeoResponse[]
  uiiByProjectId: Map<string, UIIResult>
  visible: boolean
  selectedProjectId: string | null
  emphasizedProjectIds?: Set<string> | null
  dimUnrelated?: boolean
  onSelect: (project: ProjectGeoResponse) => void
}

export function ProjectLayer({
  projects,
  uiiByProjectId,
  visible,
  selectedProjectId,
  emphasizedProjectIds = null,
  dimUnrelated = false,
  onSelect,
}: ProjectLayerProps) {
  if (!visible) return null

  return (
    <>
      {projects.map((project) => {
        const uii = uiiByProjectId.get(project.project_id)
        const isSelected = selectedProjectId === project.project_id
        const severe = isSevereUiiBand(uii?.band)
        const isEmphasized =
          !emphasizedProjectIds || emphasizedProjectIds.has(project.project_id)
        const isDimmed = dimUnrelated && emphasizedProjectIds && !isEmphasized
        const title = projectTooltipAr(
          projectTypeLabelAr(project.project_type),
          projectStatusLabelAr(project.status),
          uii?.final_score,
        )

        return (
          <AdvancedMarker
            key={project.project_id}
            position={{
              lat: project.location.lat,
              lng: project.location.lng,
            }}
            title={title}
            zIndex={isSelected ? 60 : severe ? 48 : 40}
            onClick={() => onSelect(project)}
          >
            <button
              type="button"
              aria-label={title}
              className={`map-gmarker map-gmarker--project ${isSelected ? 'is-selected' : ''} ${isDimmed ? 'is-dimmed' : ''} ${severe ? 'is-severe' : ''}`}
            >
              {(isSelected || (dimUnrelated && isEmphasized)) ? (
                <span className="map-gmarker__label">{projectTypeLabelAr(project.project_type)}</span>
              ) : null}
            </button>
          </AdvancedMarker>
        )
      })}
    </>
  )
}
