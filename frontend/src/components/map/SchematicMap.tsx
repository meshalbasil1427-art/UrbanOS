import { useMemo, useState } from 'react'

import { roadGeometryPaths } from '../../lib/geoGeometry'
import { roadNameLabelAr } from '../../lib/displayLabels'
import { roadTooltipAr } from '../../lib/mapCopy'
import {
  URI_BAND_COLORS,
  isElevatedUiiBand,
  isPriorityUriBand,
  isSevereUiiBand,
} from '../../lib/mapStyles'
import type { LayerVisibility } from '../ui/LayerToggle'
import type {
  DistrictGeoResponse,
  FacilityGeoResponse,
  MapSelection,
  ProjectGeoResponse,
  RoadGeoResponse,
  UIIResult,
  URIResult,
} from '../../types/api'

interface SchematicMapProps {
  roads: RoadGeoResponse[]
  projects: ProjectGeoResponse[]
  facilities: FacilityGeoResponse[]
  districts: DistrictGeoResponse[]
  uriByRoadId: Map<string, URIResult>
  uiiByProjectId: Map<string, UIIResult>
  visibility: LayerVisibility
  selection: MapSelection | null
  focusRoadId: string | null
  relatedProjects: ProjectGeoResponse[]
  relatedFacilities: FacilityGeoResponse[]
  onRoadSelect: (road: RoadGeoResponse) => void
  onProjectSelect: (project: ProjectGeoResponse) => void
  onFacilitySelect: (facility: FacilityGeoResponse) => void
  onDistrictSelect: (district: DistrictGeoResponse) => void
}

const VIEW_WIDTH = 1000
const PAD_FRACTION = 0.08

interface Projector {
  width: number
  height: number
  project: (lng: number, lat: number) => { x: number; y: number }
}

/** Equirectangular projection that preserves geographic aspect for the city. */
function buildProjector(
  points: { lat: number; lng: number }[],
): Projector | null {
  let minLat = Infinity
  let maxLat = -Infinity
  let minLng = Infinity
  let maxLng = -Infinity
  for (const p of points) {
    if (!Number.isFinite(p.lat) || !Number.isFinite(p.lng)) continue
    minLat = Math.min(minLat, p.lat)
    maxLat = Math.max(maxLat, p.lat)
    minLng = Math.min(minLng, p.lng)
    maxLng = Math.max(maxLng, p.lng)
  }
  if (!Number.isFinite(minLat)) return null

  let latSpan = maxLat - minLat
  let lngSpan = maxLng - minLng
  if (latSpan <= 0) latSpan = 0.01
  if (lngSpan <= 0) lngSpan = 0.01

  const latPad = latSpan * PAD_FRACTION
  const lngPad = lngSpan * PAD_FRACTION
  const south = minLat - latPad
  const north = maxLat + latPad
  const west = minLng - lngPad
  const east = maxLng + lngPad

  const cosLat = Math.max(0.2, Math.cos((minLat + maxLat) / 2 * (Math.PI / 180)))
  const spanLat = north - south
  const spanLng = east - west
  const height = (VIEW_WIDTH * spanLat) / (spanLng * cosLat)

  return {
    width: VIEW_WIDTH,
    height,
    project: (lng: number, lat: number) => ({
      x: ((lng - west) / spanLng) * VIEW_WIDTH,
      y: ((north - lat) / spanLat) * height,
    }),
  }
}

/**
 * Schematic operations map — a resilient, on-brand fallback used when a
 * Google Maps key/mapId is not configured. It renders the real road, project,
 * facility and district geometry returned by the backend, with the same
 * selection / hover / click semantics as the Google-backed map so the full
 * decision journey stays usable without external map tiles. Deliberately
 * labelled as a schematic view — it is not a satellite or street basemap.
 */
export function SchematicMap({
  roads,
  projects,
  facilities,
  districts,
  uriByRoadId,
  uiiByProjectId,
  visibility,
  selection,
  focusRoadId,
  relatedProjects,
  relatedFacilities,
  onRoadSelect,
  onProjectSelect,
  onFacilitySelect,
  onDistrictSelect,
}: SchematicMapProps) {
  const [hoveredRoadId, setHoveredRoadId] = useState<string | null>(null)

  const selectedRoadId = selection?.type === 'road' ? selection.road.road_id : null
  const selectedProjectId =
    selection?.type === 'project' ? selection.project.project_id : null
  const selectedFacilityId =
    selection?.type === 'facility' ? selection.facility.facility_id : null
  const selectedDistrictName =
    selection?.type === 'district' ? selection.district.district_name : null

  const roadFocused = focusRoadId != null
  const relatedProjectIds = useMemo(
    () => new Set(relatedProjects.map((p) => p.project_id)),
    [relatedProjects],
  )
  const relatedFacilityIds = useMemo(
    () => new Set(relatedFacilities.map((f) => f.facility_id)),
    [relatedFacilities],
  )

  const projector = useMemo(() => {
    const points: { lat: number; lng: number }[] = []
    for (const road of roads) {
      for (const path of roadGeometryPaths(road.geometry)) {
        for (const pt of path) points.push(pt)
      }
    }
    for (const project of projects) points.push(project.location)
    for (const facility of facilities) points.push(facility.location)
    for (const district of districts) points.push(district.centroid)
    return buildProjector(points)
  }, [roads, projects, facilities, districts])

  const roadPaths = useMemo(() => {
    if (!projector || !visibility.roads) return []
    return roads.map((road) => {
      const uri = uriByRoadId.get(road.road_id)
      const d = roadGeometryPaths(road.geometry)
        .map((path) =>
          path
            .map((pt, i) => {
              const { x, y } = projector.project(pt.lng, pt.lat)
              return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
            })
            .join(' '),
        )
        .join(' ')
      return { road, d, priority: isPriorityUriBand(uri?.band), band: uri?.band }
    })
  }, [projector, roads, uriByRoadId, visibility.roads])

  const hoveredRoad = hoveredRoadId
    ? roads.find((r) => r.road_id === hoveredRoadId)
    : null
  const hoverTooltip = hoveredRoad
    ? roadTooltipAr(
        roadNameLabelAr(hoveredRoad.road_name),
        uriByRoadId.get(hoveredRoad.road_id)?.final_score,
      )
    : null

  if (!projector) {
    return (
      <div
        className="flex h-full w-full items-center justify-center px-6 text-center text-sm text-[var(--urban-text-muted)]"
        style={{ background: 'var(--rased-bg-canvas)' }}
      >
        لا توجد بيانات مكانية لعرضها في العرض التخطيطي.
      </div>
    )
  }

  return (
    <div className="schematic-map" role="img" aria-label="عرض تخطيطي لشبكة الطرق والمشاريع">
      <svg
        className="schematic-map__svg"
        viewBox={`0 0 ${projector.width} ${projector.height}`}
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <pattern
            id="schematic-grid"
            width="48"
            height="48"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M48 0H0V48"
              fill="none"
              stroke="rgba(71,167,255,0.08)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect
          x={0}
          y={0}
          width={projector.width}
          height={projector.height}
          fill="url(#schematic-grid)"
        />

        {/* Districts — faint context polygons behind everything. */}
        {visibility.districts
          ? districts.map((district) => {
              const c = projector.project(
                district.centroid.lng,
                district.centroid.lat,
              )
              const isSel = selectedDistrictName === district.district_name
              return (
                <circle
                  key={district.district_name}
                  cx={c.x}
                  cy={c.y}
                  r={26}
                  fill="rgba(35,136,255,0.06)"
                  stroke={
                    isSel ? 'var(--rased-accent-primary)' : 'rgba(71,167,255,0.35)'
                  }
                  strokeWidth={isSel ? 2 : 1}
                  strokeDasharray="4 4"
                  style={{ cursor: 'pointer' }}
                  onClick={() => onDistrictSelect(district)}
                />
              )
            })
          : null}

        {/* Roads. */}
        {roadPaths.map(({ road, d, priority, band }) => {
          const isSelected = selectedRoadId === road.road_id
          const isFocused = focusRoadId === road.road_id
          const active = isSelected || isFocused
          const isHovered = hoveredRoadId === road.road_id
          const dimmed = (selectedRoadId != null || roadFocused) && !active
          const priorityColor =
            priority && band ? (URI_BAND_COLORS[band] ?? null) : null
          const baseColor = active
            ? '#4bd4ff'
            : isHovered
              ? '#47a7ff'
              : priorityColor ?? 'rgba(120,170,235,0.75)'
          /* Fragile / priority roads lead visually so "which road needs
           * attention" reads at a glance, even before any selection. */
          const priorityLead = priorityColor != null && !active && !dimmed
          const baseWeight = active ? 5 : isHovered ? 4 : priorityLead ? 4 : 3
          return (
            <g key={road.road_id}>
              {active ? (
                <path
                  d={d}
                  fill="none"
                  stroke="#4bd4ff"
                  strokeOpacity={0.25}
                  strokeWidth={13}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}
              {priorityLead ? (
                <path
                  d={d}
                  fill="none"
                  stroke={priorityColor ?? undefined}
                  strokeOpacity={0.22}
                  strokeWidth={10}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}
              <path
                d={d}
                fill="none"
                stroke={baseColor}
                strokeOpacity={dimmed ? 0.25 : active ? 1 : priorityLead ? 0.95 : 0.8}
                strokeWidth={baseWeight}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ cursor: 'pointer' }}
                onClick={() => onRoadSelect(road)}
                onMouseEnter={() => setHoveredRoadId(road.road_id)}
                onMouseLeave={() =>
                  setHoveredRoadId((c) => (c === road.road_id ? null : c))
                }
              />
            </g>
          )
        })}

        {/* Facilities. */}
        {visibility.facilities
          ? facilities.map((facility) => {
              const p = projector.project(
                facility.location.lng,
                facility.location.lat,
              )
              const isSel = selectedFacilityId === facility.facility_id
              const dimmed =
                roadFocused && !relatedFacilityIds.has(facility.facility_id)
              const size = isSel ? 11 : 8
              return (
                <rect
                  key={facility.facility_id}
                  x={p.x - size / 2}
                  y={p.y - size / 2}
                  width={size}
                  height={size}
                  rx={2}
                  fill="var(--rased-facility)"
                  stroke={isSel ? 'var(--rased-accent-primary)' : 'rgba(4,9,20,0.7)'}
                  strokeWidth={isSel ? 2.5 : 1}
                  opacity={dimmed ? 0.3 : 1}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onFacilitySelect(facility)}
                />
              )
            })
          : null}

        {/* Projects — drawn last so they sit on top. */}
        {visibility.projects
          ? projects.map((project) => {
              const p = projector.project(
                project.location.lng,
                project.location.lat,
              )
              const uii = uiiByProjectId.get(project.project_id)
              const isSel = selectedProjectId === project.project_id
              const elevated = isElevatedUiiBand(uii?.band)
              const severe = isSevereUiiBand(uii?.band)
              const dimmed =
                roadFocused && !relatedProjectIds.has(project.project_id)
              const r = isSel ? 10 : elevated ? 8 : 6.5
              return (
                <g
                  key={project.project_id}
                  opacity={dimmed ? 0.3 : 1}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onProjectSelect(project)}
                >
                  {isSel ? (
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={r + 6}
                      fill="rgba(75,212,255,0.28)"
                    />
                  ) : null}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={r}
                    fill="var(--rased-project)"
                    stroke={isSel ? 'var(--rased-accent-primary)' : 'rgba(4,9,20,0.85)'}
                    strokeWidth={isSel ? 3 : elevated ? 2.5 : 2}
                  />
                  <circle cx={p.x} cy={p.y} r={r * 0.32} fill="#f8fbff" />
                  {severe ? (
                    <circle
                      cx={p.x + r * 0.72}
                      cy={p.y - r * 0.72}
                      r={3}
                      fill="var(--urban-danger)"
                      stroke="rgba(4,9,20,0.95)"
                      strokeWidth={1}
                    />
                  ) : null}
                </g>
              )
            })
          : null}
      </svg>

      <span className="schematic-map__badge">عرض تخطيطي</span>

      {hoverTooltip ? (
        <div className="schematic-map__tooltip">{hoverTooltip}</div>
      ) : null}
    </div>
  )
}
