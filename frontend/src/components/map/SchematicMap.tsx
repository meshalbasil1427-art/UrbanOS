import { useMemo, useState, type KeyboardEvent } from 'react'

import { roadGeometryPaths, type LatLngLiteral } from '../../lib/geoGeometry'
import {
  facilityNameLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
} from '../../lib/displayLabels'
import { coordinationLevelAr } from '../../lib/mapCopy'
import { assessRoadGeometry, renderableRoads } from '../../lib/spatialTruth'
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
import type { CoordinationMapContext } from './MapView'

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
  coordinationContext: CoordinationMapContext | null
  relatedProjects: ProjectGeoResponse[]
  relatedFacilities: FacilityGeoResponse[]
  onRoadSelect: (road: RoadGeoResponse) => void
  onProjectSelect: (project: ProjectGeoResponse) => void
  onFacilitySelect: (facility: FacilityGeoResponse) => void
  onDistrictSelect: (district: DistrictGeoResponse) => void
}

const VIEW_WIDTH = 1000
const VIEW_HEIGHT = 620
const PAD = 70

interface Projector {
  project: (lng: number, lat: number) => { x: number; y: number }
}

function validPoint(point: LatLngLiteral): boolean {
  return Number.isFinite(point.lat) && Number.isFinite(point.lng)
}

function buildProjector(points: LatLngLiteral[]): Projector | null {
  const valid = points.filter(validPoint)
  if (valid.length === 0) return null
  let minLat = Infinity
  let maxLat = -Infinity
  let minLng = Infinity
  let maxLng = -Infinity
  for (const point of valid) {
    minLat = Math.min(minLat, point.lat)
    maxLat = Math.max(maxLat, point.lat)
    minLng = Math.min(minLng, point.lng)
    maxLng = Math.max(maxLng, point.lng)
  }
  const latSpan = Math.max(maxLat - minLat, 0.0001)
  const lngSpan = Math.max(maxLng - minLng, 0.0001)
  return {
    project: (lng, lat) => ({
      x: PAD + ((lng - minLng) / lngSpan) * (VIEW_WIDTH - PAD * 2),
      y: PAD + ((maxLat - lat) / latSpan) * (VIEW_HEIGHT - PAD * 2),
    }),
  }
}

function roadPoints(road: RoadGeoResponse): LatLngLiteral[] {
  return roadGeometryPaths(road.geometry).flat().filter(validPoint)
}

function activate(event: KeyboardEvent<SVGGElement | SVGPathElement>, action: () => void) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    action()
  }
}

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
  coordinationContext,
  relatedProjects,
  relatedFacilities,
  onRoadSelect,
  onProjectSelect,
  onFacilitySelect,
  onDistrictSelect,
}: SchematicMapProps) {
  const [hoveredRoadId, setHoveredRoadId] = useState<string | null>(null)
  const selectedRoadId = selection?.type === 'road' ? selection.road.road_id : null
  const selectedProjectId = selection?.type === 'project' ? selection.project.project_id : null
  const selectedFacilityId = selection?.type === 'facility' ? selection.facility.facility_id : null
  const selectedDistrictName = selection?.type === 'district' ? selection.district.district_name : null
  const mode = coordinationContext ? 'coordination' : selection ? 'selection' : 'overview'
  const spatiallyVerifiedRoads = useMemo(() => renderableRoads(roads), [roads])
  const focusedRoadGeometryUnavailable = Boolean(
    focusRoadId && roads.find((road) => road.road_id === focusRoadId && !assessRoadGeometry(road).renderable),
  )

  const priorityRoadIds = useMemo(() => {
    return new Set(
      roads
        .filter((road) => isPriorityUriBand(uriByRoadId.get(road.road_id)?.band))
        .sort(
          (a, b) =>
            (uriByRoadId.get(a.road_id)?.final_score ?? 101) -
            (uriByRoadId.get(b.road_id)?.final_score ?? 101),
        )
        .slice(0, 5)
        .map((road) => road.road_id),
    )
  }, [roads, uriByRoadId])

  const relatedProjectIds = useMemo(
    () => new Set(relatedProjects.map((project) => project.project_id)),
    [relatedProjects],
  )
  const relatedFacilityIds = useMemo(
    () => new Set(relatedFacilities.map((facility) => facility.facility_id)),
    [relatedFacilities],
  )
  const coordinationProjectIds = useMemo(
    () => new Set(coordinationContext?.projects.map((project) => project.project_id) ?? []),
    [coordinationContext],
  )
  const coordinationRoadIds = useMemo(
    () => new Set(coordinationContext?.projects.map((project) => project.road_id) ?? []),
    [coordinationContext],
  )

  const projector = useMemo(() => {
    const points: LatLngLiteral[] = []
    if (coordinationContext) {
      for (const project of coordinationContext.projects) points.push(project.location)
      for (const road of roads) {
        if (coordinationRoadIds.has(road.road_id)) points.push(...roadPoints(road))
      }
    } else if (focusRoadId) {
      const road = roads.find((item) => item.road_id === focusRoadId)
      if (road) points.push(...roadPoints(road))
      for (const project of relatedProjects) points.push(project.location)
      for (const facility of relatedFacilities) points.push(facility.location)
    } else {
      for (const road of roads) {
        if (priorityRoadIds.has(road.road_id)) points.push(...roadPoints(road))
      }
    }
    if (points.length === 0) {
      for (const road of roads) points.push(...roadPoints(road))
      for (const project of projects) points.push(project.location)
    }
    return buildProjector(points)
  }, [coordinationContext, coordinationRoadIds, focusRoadId, priorityRoadIds, projects, relatedFacilities, relatedProjects, roads])

  const roadPaths = useMemo(() => {
    if (!projector || !visibility.roads) return []
    return spatiallyVerifiedRoads.flatMap((road) => {
      const paths = roadGeometryPaths(road.geometry).filter((path) => path.some(validPoint))
      if (paths.length === 0) return []
      const projectedPaths = paths.map((path) =>
        path.filter(validPoint).map((point) => projector.project(point.lng, point.lat)),
      )
      const d = projectedPaths
        .map((path) => path.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' '))
        .join(' ')
      const longest = projectedPaths.reduce((best, path) => (path.length > best.length ? path : best), [] as { x: number; y: number }[])
      const labelPoint = longest[Math.floor(longest.length / 2)]
      return [{ road, d, labelPoint }]
    })
  }, [projector, spatiallyVerifiedRoads, visibility.roads])

  if (!projector) {
    return <div className="flex h-full items-center justify-center px-6 text-center text-sm text-[var(--urban-text-muted)]">لا توجد بيانات مكانية لعرضها في العرض التخطيطي.</div>
  }

  const coordinationPoints = coordinationContext?.projects.map((project) =>
    projector.project(project.location.lng, project.location.lat),
  )

  return (
    <div className="schematic-map" aria-label="عرض تخطيطي تفاعلي لشبكة الطرق والمشاريع">
      {focusedRoadGeometryUnavailable ? <p className="schematic-map__geometry-note">مسار الطريق التفصيلي غير متاح بمستوى موثوق؛ أُخفي الخط التقريبي وتظل العناصر المرتبطة ظاهرة.</p> : null}
      <svg className="schematic-map__svg" viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="schematic-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M48 0H0V48" fill="none" stroke="color-mix(in srgb, var(--status-coordination) 6%, transparent)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={VIEW_WIDTH} height={VIEW_HEIGHT} fill="url(#schematic-grid)" />

        {visibility.districts && mode === 'overview' ? districts.map((district) => {
          if (!validPoint(district.centroid)) return null
          const point = projector.project(district.centroid.lng, district.centroid.lat)
          const selected = selectedDistrictName === district.district_name
          return (
            <circle key={district.district_name} cx={point.x} cy={point.y} r={24} className={selected ? 'schematic-map__district is-selected' : 'schematic-map__district'} onClick={() => onDistrictSelect(district)} />
          )
        }) : null}

        {roadPaths.map(({ road, d, labelPoint }) => {
          const selected = selectedRoadId === road.road_id
          const focused = focusRoadId === road.road_id
          const coordinated = coordinationRoadIds.has(road.road_id)
          const priority = priorityRoadIds.has(road.road_id)
          const active = selected || focused || coordinated || (mode === 'overview' && priority)
          const dimmed = mode !== 'overview' ? !active : !priority
          const hovered = hoveredRoadId === road.road_id
          const color = active ? '#1f4e42' : URI_BAND_COLORS[uriByRoadId.get(road.road_id)?.band ?? ''] ?? '#347563'
          const showLabel = Boolean(labelPoint && active)
          return (
            <g key={road.road_id}>
              {active ? <path d={d} fill="none" stroke="#ffffff" strokeOpacity="0.9" strokeWidth={active ? 9 : 14} strokeLinecap="round" strokeLinejoin="round" /> : null}
              <path d={d} fill="none" stroke={hovered ? '#1f4e42' : color} strokeOpacity={dimmed ? 0.16 : 0.95} strokeWidth={active ? 5 : 2.5} strokeLinecap="round" strokeLinejoin="round" />
              <path d={d} fill="none" stroke="transparent" strokeWidth={20} role="button" tabIndex={0} aria-label={`فتح ${roadNameLabelAr(road.road_name)}`} className="schematic-map__road-hit" onClick={() => onRoadSelect(road)} onKeyDown={(event) => activate(event, () => onRoadSelect(road))} onMouseEnter={() => setHoveredRoadId(road.road_id)} onMouseLeave={() => setHoveredRoadId((current) => current === road.road_id ? null : current)} />
              {showLabel ? <text x={labelPoint.x} y={labelPoint.y - 12} className="schematic-map__road-label" textAnchor="middle">{roadNameLabelAr(road.road_name)}</text> : null}
            </g>
          )
        })}

        {coordinationPoints?.length === 2 ? (
          <g aria-hidden="true">
            <line x1={coordinationPoints[0].x} y1={coordinationPoints[0].y} x2={coordinationPoints[1].x} y2={coordinationPoints[1].y} className="schematic-map__coordination-line" />
            <text x={(coordinationPoints[0].x + coordinationPoints[1].x) / 2} y={(coordinationPoints[0].y + coordinationPoints[1].y) / 2 - 12} className="schematic-map__coordination-label" textAnchor="middle">فرصة تنسيق {coordinationLevelAr(coordinationContext?.band)}</text>
          </g>
        ) : null}

        {visibility.facilities ? facilities.map((facility) => {
          if (!validPoint(facility.location)) return null
          const related = relatedFacilityIds.has(facility.facility_id)
          if (mode !== 'overview' && !related && selectedFacilityId !== facility.facility_id) return null
          const point = projector.project(facility.location.lng, facility.location.lat)
          const selected = selectedFacilityId === facility.facility_id
          return <rect key={facility.facility_id} x={point.x - 7} y={point.y - 7} width={14} height={14} rx={3} className={selected ? 'schematic-map__facility is-selected' : 'schematic-map__facility'} role="button" tabIndex={0} aria-label={`فتح ${facilityNameLabelAr(facility.facility_type)}`} onClick={() => onFacilitySelect(facility)} onKeyDown={(event) => activate(event, () => onFacilitySelect(facility))} />
        }) : null}

        {visibility.projects ? projects.map((project) => {
          if (!validPoint(project.location)) return null
          const selected = selectedProjectId === project.project_id
          const coordinated = coordinationProjectIds.has(project.project_id)
          const related = relatedProjectIds.has(project.project_id)
          const uii = uiiByProjectId.get(project.project_id)
          const elevated = isElevatedUiiBand(uii?.band)
          const severe = isSevereUiiBand(uii?.band)
          const onPriorityRoad = priorityRoadIds.has(project.road_id)
          const emphasized = selected || coordinated || related || (mode === 'overview' && onPriorityRoad && elevated)
          const dimmed = mode !== 'overview' ? !emphasized : !onPriorityRoad
          const point = projector.project(project.location.lng, project.location.lat)
          const radius = selected || coordinated ? 14 : emphasized ? 11 : 8
          const label = coordinated ? coordinationContext?.labels[coordinationContext.projects[0].project_id === project.project_id ? 0 : 1] : projectTypeLabelAr(project.project_type)
          const coordinationIndex = coordinated
            ? coordinationContext?.projects[0].project_id === project.project_id ? 0 : 1
            : null
          const labelX = coordinationIndex === 0 ? point.x - 68 : coordinationIndex === 1 ? point.x + 68 : point.x
          const labelY = coordinationIndex === 1 ? point.y - radius - 13 : point.y + radius + 18
          return (
            <g key={project.project_id} role="button" tabIndex={0} aria-label={`فتح ${label}`} className={`schematic-map__project${dimmed ? ' is-dimmed' : ''}`} onClick={() => onProjectSelect(project)} onKeyDown={(event) => activate(event, () => onProjectSelect(project))}>
              <circle cx={point.x} cy={point.y} r={22} fill="transparent" />
              {emphasized ? <circle cx={point.x} cy={point.y} r={radius + 7} fill="rgba(52,117,99,0.14)" /> : null}
              <circle cx={point.x} cy={point.y} r={radius} fill="var(--rased-project)" stroke={selected || coordinated ? '#1f4e42' : '#ffffff'} strokeWidth={3} />
              <circle cx={point.x} cy={point.y} r={3} fill="#ffffff" />
              {severe ? <circle cx={point.x + radius * 0.7} cy={point.y - radius * 0.7} r={4} fill="var(--urban-danger)" /> : null}
              {emphasized ? <text x={labelX} y={labelY} className="schematic-map__project-label" textAnchor="middle">{label}</text> : null}
            </g>
          )
        }) : null}
      </svg>
      <span className="schematic-map__badge"><span>{mode === 'coordination' ? 'فرصة تنسيق' : mode === 'selection' ? 'حالة محددة' : 'نظرة تشغيلية'}</span><span aria-hidden="true"> · </span><span>عرض تخطيطي</span></span>
    </div>
  )
}
