import { Fragment, useState } from 'react'
import { CircleMarker, Tooltip } from 'react-leaflet'
import type { LeafletMouseEvent } from 'leaflet'

import {
  APPROXIMATE_POSITION_BADGE_AR,
  projectTypeLabelAr,
  uiiBandLabelAr,
  unavailableLabel,
} from '../../lib/displayLabels'
import { pointToLeaflet } from '../../lib/geoUtils'
import {
  SELECTION_HIGHLIGHT,
  isElevatedUiiBand,
  projectMarkerFillOpacity,
  projectMarkerRadius,
  projectMarkerStrokeWeight,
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

function projectTooltip(
  project: ProjectGeoResponse,
  uii: UIIResult | undefined,
): string {
  const type = projectTypeLabelAr(project.project_type)
  const band = uii ? uiiBandLabelAr(uii.band) : unavailableLabel()
  const score = uii ? String(uii.final_score) : unavailableLabel()
  return [
    `<strong>${project.project_id}</strong>`,
    type,
    `UII ${score} · ${band}`,
    `<span style="opacity:0.8">${APPROXIMATE_POSITION_BADGE_AR}</span>`,
  ].join('<br/>')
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
  const [hoveredProjectId, setHoveredProjectId] = useState<string | null>(null)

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
        const isHovered = hoveredProjectId === project.project_id
        const elevated = isElevatedUiiBand(band)
        const isEmphasized =
          !emphasizedProjectIds || emphasizedProjectIds.has(project.project_id)
        const isDimmed = dimUnrelated && emphasizedProjectIds && !isEmphasized
        const radius = projectMarkerRadius(band, isSelected, isHovered)
        const strokeWeight = projectMarkerStrokeWeight(band, isSelected)
        const fillOpacity = isDimmed
          ? 0.18
          : isSelected
            ? 1
            : projectMarkerFillOpacity(band)

        return (
          <Fragment key={project.project_id}>
            {elevated && !isSelected && isEmphasized ? (
              <CircleMarker
                center={pointToLeaflet(project.location.lat, project.location.lng)}
                radius={radius + 2}
                pathOptions={{
                  color,
                  weight: 1,
                  fillColor: color,
                  fillOpacity: 0.22,
                }}
                interactive={false}
              />
            ) : null}
            <CircleMarker
              center={pointToLeaflet(project.location.lat, project.location.lng)}
              radius={radius}
              pathOptions={{
                color: isSelected
                  ? SELECTION_HIGHLIGHT
                  : elevated && isEmphasized
                    ? '#e2e8f0'
                    : '#0f172a',
                weight: strokeWeight,
                fillColor: color,
                fillOpacity,
                opacity: isDimmed ? 0.35 : 1,
              }}
              eventHandlers={{
                click: () => onSelect(project),
                mouseover: (event: LeafletMouseEvent) => {
                  setHoveredProjectId(project.project_id)
                  event.target.setStyle({
                    radius: projectMarkerRadius(band, isSelected, true),
                  })
                },
                mouseout: (event: LeafletMouseEvent) => {
                  setHoveredProjectId(null)
                  event.target.setStyle({
                    radius: projectMarkerRadius(band, isSelected, false),
                  })
                },
              }}
            >
              <Tooltip sticky className="map-tooltip">
                <span
                  dangerouslySetInnerHTML={{
                    __html: projectTooltip(project, uii),
                  }}
                />
              </Tooltip>
            </CircleMarker>
          </Fragment>
        )
      })}
    </>
  )
}
