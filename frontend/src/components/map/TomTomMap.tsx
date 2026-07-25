import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import { divIcon, type LatLngBoundsExpression, type LatLngExpression } from 'leaflet'
import 'leaflet/dist/leaflet.css'

import { districtGeometryPaths, roadGeometryPaths } from '../../lib/geoGeometry'
import {
  tomTomBaseTileUrl,
  tomTomFlowTileUrl,
  tomTomIncidentTileUrl,
} from '../../lib/tomTomConfig'
import { isPriorityUriBand } from '../../lib/mapStyles'
import {
  districtLabelAr,
  facilityNameLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
} from '../../lib/displayLabels'
import { tomTomRouteColor, tomTomRouteDash } from '../../lib/tomTomRouteStyles'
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
import type { AlternativeRoute, LiveTrafficIncident } from '../../types/tomTom'
import type { CoordinationMapContext } from './MapView'
import { TomTomLayerControls } from './TomTomLayerControls'
import type { MunicipalMapMode, ProjectImpactZone, TomTomVisualLayerState } from '../../types/mapDecision'
import { rasedCoverageLabelAr, type DataProfile } from '../../lib/dataProfile'
import { renderableRoads } from '../../lib/spatialTruth'

const RIYADH_CENTER: LatLngExpression = [24.7136, 46.6753]

interface TomTomMapProps {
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
  routes: AlternativeRoute[]
  incidents: LiveTrafficIncident[]
  mode: MunicipalMapMode
  impactZone: ProjectImpactZone | null
  tomTomLayers: TomTomVisualLayerState
  cameraToken: string
  overviewToken: string
  runtimeDataProfile: DataProfile | null
  onFatalError: () => void
  onProviderReady?: () => void
  onVisibilityChange: (visibility: LayerVisibility) => void
  onTomTomLayersChange: (layers: TomTomVisualLayerState) => void
  onRoadSelect: (road: RoadGeoResponse) => void
  onProjectSelect: (project: ProjectGeoResponse) => void
  onFacilitySelect: (facility: FacilityGeoResponse) => void
  onDistrictSelect: (district: DistrictGeoResponse) => void
}

function MapZoomObserver({ onZoom }: { onZoom: (zoom: number) => void }) {
  const map = useMapEvents({ zoomend: () => onZoom(map.getZoom()) })
  return null
}

function roadPoints(road: RoadGeoResponse): LatLngExpression[] {
  return roadGeometryPaths(road.geometry).flat().map((point) => [point.lat, point.lng])
}

function allBounds(props: Pick<TomTomMapProps, 'roads' | 'projects' | 'facilities'>): LatLngBoundsExpression | null {
  const points: [number, number][] = []
  for (const road of props.roads) {
    for (const point of roadGeometryPaths(road.geometry).flat()) points.push([point.lat, point.lng])
  }
  for (const project of props.projects) points.push([project.location.lat, project.location.lng])
  for (const facility of props.facilities) points.push([facility.location.lat, facility.location.lng])
  return points.length > 0 ? points : null
}

function TomTomCamera({ selection, focusRoadId, coordinationContext, roads, projects, facilities, cameraToken, overviewToken }: Pick<TomTomMapProps, 'selection' | 'focusRoadId' | 'coordinationContext' | 'roads' | 'projects' | 'facilities' | 'cameraToken' | 'overviewToken'>) {
  const map = useMap()
  useEffect(() => {
    let points: LatLngExpression[] = []
    if (coordinationContext) {
      points = coordinationContext.projects.map((project) => [project.location.lat, project.location.lng])
    } else if (focusRoadId) {
      const road = roads.find((item) => item.road_id === focusRoadId)
      if (road) points = roadPoints(road)
    } else if (selection?.type === 'project') {
      points = [[selection.project.location.lat, selection.project.location.lng]]
    } else if (selection?.type === 'facility') {
      points = [[selection.facility.location.lat, selection.facility.location.lng]]
    } else if (selection?.type === 'district') {
      points = [[selection.district.centroid.lat, selection.district.centroid.lng]]
    }
    if (points.length === 1) map.flyTo(points[0], 14, { duration: 0.45 })
    else if (points.length > 1) map.fitBounds(points as LatLngBoundsExpression, { padding: [60, 60], maxZoom: 15 })
    else {
      const bounds = allBounds({ roads, projects, facilities })
      if (bounds) map.fitBounds(bounds, { padding: [48, 48], maxZoom: 13 })
    }
  }, [map, selection, focusRoadId, coordinationContext, roads, projects, facilities, cameraToken, overviewToken])
  return null
}

export function TomTomMap(props: TomTomMapProps) {
  const [trafficError, setTrafficError] = useState(false)
  const [arabicViewAvailable, setArabicViewAvailable] = useState(true)
  const [zoom, setZoom] = useState(11)
  const baseErrors = useRef(0)
  const selectedRoadId = props.selection?.type === 'road' ? props.selection.road.road_id : null
  const selectedProjectId = props.selection?.type === 'project' ? props.selection.project.project_id : null
  const selectedFacilityId = props.selection?.type === 'facility' ? props.selection.facility.facility_id : null
  const coordinationIds = useMemo(() => new Set(props.coordinationContext?.projects.map((project) => project.project_id) ?? []), [props.coordinationContext])
  const roadById = useMemo(
    () => new Map(props.roads.map((road) => [road.road_id, road])),
    [props.roads],
  )
  const priorityProjectIds = useMemo(
    () => new Set(props.projects.filter((project) =>
      ['High', 'Severe', 'Critical'].includes(props.uiiByProjectId.get(project.project_id)?.band ?? ''),
    ).map((project) => project.project_id)),
    [props.projects, props.uiiByProjectId],
  )
  const spatiallyVerifiedRoads = useMemo(() => renderableRoads(props.roads), [props.roads])
  const hiddenApproximateRoadCount = props.roads.length - spatiallyVerifiedRoads.length
  const visibleRoads = useMemo(() => spatiallyVerifiedRoads.filter((road) =>
    props.mode === 'coordination'
      ? props.coordinationContext?.projects.some((project) => project.road_id === road.road_id)
      : props.tomTomLayers.allRoads ||
        road.road_id === props.focusRoadId ||
        isPriorityUriBand(props.uriByRoadId.get(road.road_id)?.band),
  ), [spatiallyVerifiedRoads, props.mode, props.tomTomLayers.allRoads, props.focusRoadId, props.uriByRoadId, props.coordinationContext])
  const visibleFacilities = useMemo(() => {
    if (props.mode === 'overview') return props.tomTomLayers.facilities ? props.facilities : []
    const related = new Set(props.relatedFacilities.map((facility) => facility.facility_id))
    return props.facilities.filter((facility) => props.tomTomLayers.facilities || related.has(facility.facility_id))
  }, [props.mode, props.tomTomLayers.facilities, props.facilities, props.relatedFacilities])
  const projectClusters = useMemo(() => {
    const groups = new Map<string, ProjectGeoResponse[]>()
    for (const project of props.projects) {
      if (project.project_id === selectedProjectId) continue
      const district = roadById.get(project.road_id)?.district ?? 'غير محدد'
      const group = groups.get(district) ?? []
      group.push(project)
      groups.set(district, group)
    }
    return [...groups.entries()].map(([district, projects]) => ({
      district,
      projects,
      center: {
        lat: projects.reduce((sum, project) => sum + project.location.lat, 0) / projects.length,
        lng: projects.reduce((sum, project) => sum + project.location.lng, 0) / projects.length,
      },
      priorityCount: projects.filter((project) => priorityProjectIds.has(project.project_id)).length,
      coordinationCount: projects.filter((project) => coordinationIds.has(project.project_id)).length,
    }))
  }, [props.projects, priorityProjectIds, coordinationIds, selectedProjectId, roadById])
  const showIndividualOrdinaryProjects = zoom >= 14 || props.tomTomLayers.allProjects
  const toggleTomTomLayer = (key: keyof TomTomVisualLayerState) => {
    props.onTomTomLayersChange({ ...props.tomTomLayers, [key]: !props.tomTomLayers[key] })
  }

  return (
    <div className="relative h-full w-full tomtom-map" dir="rtl">
      <MapContainer center={RIYADH_CENTER} zoom={11} zoomControl className="h-full w-full" preferCanvas>
        <MapZoomObserver onZoom={setZoom} />
        <TileLayer
          key={arabicViewAvailable ? 'tomtom-arabic-view' : 'tomtom-default-view'}
          url={tomTomBaseTileUrl(arabicViewAvailable)}
          attribution="© TomTom"
          eventHandlers={{
            tileerror: () => {
              baseErrors.current += 1
              if (arabicViewAvailable && baseErrors.current >= 6) {
                baseErrors.current = 0
                setArabicViewAvailable(false)
              } else if (!arabicViewAvailable && baseErrors.current >= 16) {
                props.onFatalError()
              }
            },
            tileload: () => {
              baseErrors.current = 0
              props.onProviderReady?.()
            },
          }}
        />
        {props.tomTomLayers.traffic ? <TileLayer url={tomTomFlowTileUrl()} opacity={0.58} zIndex={250} eventHandlers={{ tileerror: () => setTrafficError(true), tileload: () => setTrafficError(false) }} /> : null}
        {props.tomTomLayers.incidents ? <TileLayer url={tomTomIncidentTileUrl()} opacity={0.72} zIndex={260} /> : null}

        {props.visibility.districts ? props.districts.map((district) => districtGeometryPaths(district.geometry).map((polygon, index) => (
          <Polygon key={`${district.district_name}-${index}`} positions={polygon[0].map((point) => [point.lat, point.lng])} pathOptions={{ color: '#5277a8', weight: 1, fillColor: '#5277a8', fillOpacity: 0.08, dashArray: '4 4' }} eventHandlers={{ click: () => props.onDistrictSelect(district) }} />
        ))) : null}

        {props.visibility.roads ? visibleRoads.map((road) => {
          const selected = road.road_id === (props.focusRoadId ?? selectedRoadId)
          const priority = isPriorityUriBand(props.uriByRoadId.get(road.road_id)?.band)
          return <Polyline key={road.road_id} positions={roadPoints(road)} pathOptions={{ color: selected ? '#1f4e42' : priority ? '#e3544a' : '#347563', weight: selected ? 6 : priority ? 5 : 4, opacity: selected ? 1 : priority ? 0.95 : 0.85 }} eventHandlers={{ click: () => props.onRoadSelect(road) }}><Tooltip direction="top" sticky>{roadNameLabelAr(road.road_name)}</Tooltip></Polyline>
        }) : null}

        {props.routes.map((route, index) => <Polyline key={route.id} positions={route.geometry.map((point) => [point.lat, point.lng])} pathOptions={{ color: tomTomRouteColor(index), weight: index === 0 ? 6 : 4, opacity: 0.9, dashArray: tomTomRouteDash(index) }}><Tooltip direction="top">المسار {index + 1} · {Math.round(route.travelTimeSeconds / 60)} دقيقة</Tooltip></Polyline>)}

        {props.impactZone && props.tomTomLayers.impactZone ? <>
          <Circle center={[props.impactZone.center.lat, props.impactZone.center.lng]} radius={props.impactZone.extendedRadiusMeters} pathOptions={{ color: '#a6844f', weight: 1.5, fillColor: '#c9ae7c', fillOpacity: 0.08, dashArray: '10 8' }}><Tooltip>تأثير ممتد · {props.impactZone.extendedRadiusMeters} م</Tooltip></Circle>
          <Circle center={[props.impactZone.center.lat, props.impactZone.center.lng]} radius={props.impactZone.highRadiusMeters} pathOptions={{ color: '#d97825', weight: 1.5, fillColor: '#d97825', fillOpacity: 0.1, dashArray: '4 5' }}><Tooltip>تأثير مرتفع · {props.impactZone.highRadiusMeters} م</Tooltip></Circle>
          <Circle center={[props.impactZone.center.lat, props.impactZone.center.lng]} radius={props.impactZone.directRadiusMeters} pathOptions={{ color: '#e3544a', weight: 2, fillColor: '#e3544a', fillOpacity: 0.16 }}><Tooltip>تأثير مباشر · {props.impactZone.directRadiusMeters} م</Tooltip></Circle>
          {props.impactZone.corridorBufferMeters && props.focusRoadId ? visibleRoads.filter((road) => road.road_id === props.focusRoadId).map((road) => <Polyline key={`impact-${road.road_id}`} positions={roadPoints(road)} pathOptions={{ color: '#d97825', weight: Math.min(18, Math.max(8, props.impactZone!.corridorBufferMeters! / 8)), opacity: 0.2 }} />) : null}
        </> : null}

        {props.visibility.projects ? props.projects.filter((project) =>
          props.mode === 'coordination'
            ? coordinationIds.has(project.project_id)
            : showIndividualOrdinaryProjects ||
              priorityProjectIds.has(project.project_id) ||
              project.project_id === selectedProjectId ||
              (props.mode !== 'overview' && props.relatedProjects.some((related) => related.project_id === project.project_id)),
        ).map((project) => {
          const selected = selectedProjectId === project.project_id || coordinationIds.has(project.project_id)
          const severe = ['High', 'Severe', 'Critical'].includes(props.uiiByProjectId.get(project.project_id)?.band ?? '')
          return <CircleMarker key={project.project_id} center={[project.location.lat, project.location.lng]} radius={selected ? 11 : severe ? 9 : 7} pathOptions={{ color: selected ? '#1f4e42' : '#ffffff', fillColor: severe ? '#d97825' : '#7868a6', fillOpacity: selected ? 1 : 0.9, weight: selected ? 4 : 2 }} eventHandlers={{ click: () => props.onProjectSelect(project) }}><Tooltip direction="top">{projectTypeLabelAr(project.project_type)}</Tooltip></CircleMarker>
        }) : null}
        {props.visibility.projects && !showIndividualOrdinaryProjects ? projectClusters.map((cluster) => <Marker key={cluster.district} position={[cluster.center.lat, cluster.center.lng]} icon={divIcon({
          className: 'rased-project-cluster',
          html: `<span class="rased-project-cluster__count">${cluster.projects.length}</span><span class="rased-project-cluster__meta">${cluster.priorityCount > 0 ? `!${cluster.priorityCount}` : ''}${cluster.coordinationCount > 0 ? ` ↔${cluster.coordinationCount}` : ''}</span>`,
          iconSize: [54, 54],
          iconAnchor: [27, 27],
        })} eventHandlers={{ click: (event) => {
          event.target._map.flyTo([cluster.center.lat, cluster.center.lng], 13, { duration: 0.4 })
          const district = props.districts.find((item) => item.district_name === cluster.district)
          if (district) props.onDistrictSelect(district)
        } }}><Tooltip direction="top"><strong>{districtLabelAr(cluster.district)}</strong><br />{cluster.projects.length} مشاريع · {cluster.priorityCount} ذات أولوية · {cluster.coordinationCount} ضمن تنسيق<br />فتح ملخص الحي</Tooltip></Marker>) : null}
        {props.visibility.facilities || props.mode !== 'overview' ? visibleFacilities.map((facility) => <CircleMarker key={facility.facility_id} center={[facility.location.lat, facility.location.lng]} radius={selectedFacilityId === facility.facility_id ? 9 : 6} pathOptions={{ color: '#ffffff', fillColor: '#438b75', fillOpacity: 0.95, weight: selectedFacilityId === facility.facility_id ? 4 : 2 }} eventHandlers={{ click: () => props.onFacilitySelect(facility) }}><Tooltip direction="top">{facilityNameLabelAr(facility.facility_type)}</Tooltip></CircleMarker>) : null}
        {props.tomTomLayers.coordination && props.coordinationContext ? <Polyline positions={props.coordinationContext.projects.map((project) => [project.location.lat, project.location.lng])} pathOptions={{ color: '#5277a8', weight: 5, dashArray: '10 8' }} /> : null}
        {props.tomTomLayers.incidents ? props.incidents.slice(0, 3).flatMap((incident) => incident.coordinates.slice(0, 1).map((point, index) => <CircleMarker key={`${incident.id}-${index}`} center={[point.lat, point.lng]} radius={8} pathOptions={{ color: '#ffffff', fillColor: '#e3544a', fillOpacity: 1, weight: 2 }}><Tooltip>{incident.relevanceReasonAr}</Tooltip></CircleMarker>)) : null}
        <TomTomCamera {...props} />
      </MapContainer>
      <TomTomLayerControls
        layers={props.tomTomLayers}
        trafficError={trafficError}
        impactZoneAvailable={props.impactZone != null}
        onToggle={toggleTomTomLayer}
      />
      <p className="tomtom-map__coverage">{rasedCoverageLabelAr(props.runtimeDataProfile)}</p>
      <p className="tomtom-map__disclosure">خرائط وبيانات حركة © TomTom · هندسة راصد نموذجية لأغراض العرض</p>
      {hiddenApproximateRoadCount > 0 ? <p className="tomtom-map__geometry-note">أُخفي {hiddenApproximateRoadCount} من مسارات الطرق التقريبية لعدم توفر هندسة مصدرية موثوقة.</p> : null}
      {!arabicViewAvailable ? <p className="tomtom-map__view-note">المنظور العربي غير متاح على الاشتراك الحالي؛ الخريطة الأساسية مستمرة.</p> : null}
    </div>
  )
}
