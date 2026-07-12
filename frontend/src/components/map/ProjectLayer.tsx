import type { CSSProperties } from 'react'
import { AdvancedMarker } from '@vis.gl/react-google-maps'

import {
  MAP_TEMPORARY_POSITION_BADGE_AR,
  projectTypeLabelAr,
  uiiBandLabelAr,
  unavailableLabel,
} from '../../lib/displayLabels'
import {
  SELECTION_HIGHLIGHT,
  isElevatedUiiBand,
  uiiBandColor,
} from '../../lib/mapStyles'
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
  if (!visible) {
    return null
  }

  return (
    <>
      {projects.map((project) => {
        const uii = uiiByProjectId.get(project.project_id)
        const band = uii?.band
        const color = uiiBandColor(band)
        const isSelected = selectedProjectId === project.project_id
        const elevated = isElevatedUiiBand(band)
        const isEmphasized =
          !emphasizedProjectIds || emphasizedProjectIds.has(project.project_id)
        const isDimmed = dimUnrelated && emphasizedProjectIds && !isEmphasized
        const title = [
          project.project_id,
          projectTypeLabelAr(project.project_type),
          uii
            ? `UII ${uii.final_score} · ${uiiBandLabelAr(uii.band)}`
            : unavailableLabel(),
          MAP_TEMPORARY_POSITION_BADGE_AR,
        ].join(' — ')

        const style = {
          '--marker-fill': color,
          '--marker-ring': isSelected ? SELECTION_HIGHLIGHT : color,
        } as CSSProperties

        return (
          <AdvancedMarker
            key={project.project_id}
            position={{
              lat: project.location.lat,
              lng: project.location.lng,
            }}
            title={title}
            zIndex={isSelected ? 40 : elevated ? 30 : 20}
            onClick={() => onSelect(project)}
          >
            <button
              type="button"
              aria-label={title}
              className={`map-gmarker map-gmarker--project ${isSelected ? 'is-selected' : ''} ${isDimmed ? 'is-dimmed' : ''} ${elevated ? 'is-elevated' : ''}`}
              style={style}
            />
          </AdvancedMarker>
        )
      })}
    </>
  )
}
