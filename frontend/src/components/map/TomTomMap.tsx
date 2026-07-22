import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CircleMarker,
  MapContainer,
  Polygon,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet'
import type { LatLngBoundsExpression, LatLngExpression } from 'leaflet'
import 'leaflet/dist/leaflet.css'

import { districtGeometryPaths, roadGeometryPaths } from '../../lib/geoGeometry'
import {
  tomTomBaseTileUrl,
  tomTomFlowTileUrl,
  tomTomIncidentTileUrl,
} from '../../lib/tomTomConfig'
import { isPriorityUriBand } from '../../lib/mapStyles'
import { projectTypeLabelAr, roadNameLabelAr } from '../../lib/displayLabels'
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
  cameraToken: string
  overviewToken: string
  onFatalError: () => void
  onVisibilityChange: (visibility: LayerVisibility) => void
  onRoadSelect: (road: RoadGeoResponse) => void
  onProjectSelect: (project: ProjectGeoResponse) => void
  onFacilitySelect: (facility: FacilityGeoResponse) => void
  onDistrictSelect: (district: DistrictGeoResponse) => void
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
  const [trafficVisible, setTrafficVisible] = useState(() => sessionStorage.getItem('rased:tomtom-traffic') !== 'off')
  const [incidentsVisible, setIncidentsVisible] = useState(false)
  const [coordinationVisible, setCoordinationVisible] = useState(true)
  const [priorityRoadsOnly, setPriorityRoadsOnly] = useState(false)
  const [trafficError, setTrafficError] = useState(false)
  const [arabicViewAvailable, setArabicViewAvailable] = useState(true)
  const baseErrors = useRef(0)
  const selectedRoadId = props.selection?.type === 'road' ? props.selection.road.road_id : null
  const selectedProjectId = props.selection?.type === 'project' ? props.selection.project.project_id : null
  const selectedFacilityId = props.selection?.type === 'facility' ? props.selection.facility.facility_id : null
  const coordinationIds = useMemo(() => new Set(props.coordinationContext?.projects.map((project) => project.project_id) ?? []), [props.coordinationContext])

  const toggleTraffic = () => {
    setTrafficVisible((current) => {
      sessionStorage.setItem('rased:tomtom-traffic', current ? 'off' : 'on')
      return !current
    })
  }
  const toggleVisibility = (key: keyof LayerVisibility) => props.onVisibilityChange({ ...props.visibility, [key]: !props.visibility[key] })

  return (
    <div className="relative h-full w-full tomtom-map" dir="rtl">
      <MapContainer center={RIYADH_CENTER} zoom={11} zoomControl className="h-full w-full" preferCanvas>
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
            tileload: () => { baseErrors.current = 0 },
          }}
        />
        {trafficVisible ? <TileLayer url={tomTomFlowTileUrl()} opacity={0.72} zIndex={250} eventHandlers={{ tileerror: () => setTrafficError(true), tileload: () => setTrafficError(false) }} /> : null}
        {incidentsVisible ? <TileLayer url={tomTomIncidentTileUrl()} opacity={0.82} zIndex={260} /> : null}

        {props.visibility.districts ? props.districts.map((district) => districtGeometryPaths(district.geometry).map((polygon, index) => (
          <Polygon key={`${district.district_name}-${index}`} positions={polygon[0].map((point) => [point.lat, point.lng])} pathOptions={{ color: '#526b91', weight: 1, fillColor: '#18325a', fillOpacity: 0.08 }} eventHandlers={{ click: () => props.onDistrictSelect(district) }} />
        ))) : null}

        {props.visibility.roads ? props.roads.filter((road) => !priorityRoadsOnly || road.road_id === props.focusRoadId || isPriorityUriBand(props.uriByRoadId.get(road.road_id)?.band)).map((road) => {
          const selected = road.road_id === (props.focusRoadId ?? selectedRoadId)
          const priority = isPriorityUriBand(props.uriByRoadId.get(road.road_id)?.band)
          return <Polyline key={road.road_id} positions={roadPoints(road)} pathOptions={{ color: selected ? '#ffffff' : priority ? '#ff775c' : '#4bd4ff', weight: selected ? 9 : priority ? 6 : 3, opacity: selected ? 1 : priority ? 0.9 : 0.5 }} eventHandlers={{ click: () => props.onRoadSelect(road) }}><Tooltip direction="top" sticky>{roadNameLabelAr(road.road_name)}</Tooltip></Polyline>
        }) : null}

        {props.routes.map((route, index) => <Polyline key={route.id} positions={route.geometry.map((point) => [point.lat, point.lng])} pathOptions={{ color: tomTomRouteColor(index), weight: index === 0 ? 6 : 4, opacity: 0.9, dashArray: tomTomRouteDash(index) }}><Tooltip direction="top">المسار {index + 1} · {Math.round(route.travelTimeSeconds / 60)} دقيقة</Tooltip></Polyline>)}

        {props.visibility.projects ? props.projects.map((project) => {
          const selected = selectedProjectId === project.project_id || coordinationIds.has(project.project_id)
          const severe = ['High', 'Severe', 'Critical'].includes(props.uiiByProjectId.get(project.project_id)?.band ?? '')
          return <CircleMarker key={project.project_id} center={[project.location.lat, project.location.lng]} radius={selected ? 11 : severe ? 9 : 7} pathOptions={{ color: selected ? '#ffffff' : '#ffb454', fillColor: severe ? '#ff5f5f' : '#ffb454', fillOpacity: selected ? 1 : 0.85, weight: selected ? 4 : 2 }} eventHandlers={{ click: () => props.onProjectSelect(project) }}><Tooltip direction="top">{projectTypeLabelAr(project.project_type)}</Tooltip></CircleMarker>
        }) : null}
        {props.visibility.facilities ? props.facilities.map((facility) => <CircleMarker key={facility.facility_id} center={[facility.location.lat, facility.location.lng]} radius={selectedFacilityId === facility.facility_id ? 9 : 6} pathOptions={{ color: '#dff7ff', fillColor: '#4bd4ff', fillOpacity: 0.9, weight: selectedFacilityId === facility.facility_id ? 4 : 2 }} eventHandlers={{ click: () => props.onFacilitySelect(facility) }}><Tooltip direction="top">{facility.facility_name ?? 'مرفق بلدي'}</Tooltip></CircleMarker>) : null}
        {coordinationVisible && props.coordinationContext ? <Polyline positions={props.coordinationContext.projects.map((project) => [project.location.lat, project.location.lng])} pathOptions={{ color: '#bf7bff', weight: 5, dashArray: '10 8' }} /> : null}
        {incidentsVisible ? props.incidents.flatMap((incident) => incident.coordinates.slice(0, 1).map((point, index) => <CircleMarker key={`${incident.id}-${index}`} center={[point.lat, point.lng]} radius={8} pathOptions={{ color: '#fff', fillColor: '#ff4d62', fillOpacity: 1, weight: 2 }}><Tooltip>{incident.categoryAr}</Tooltip></CircleMarker>)) : null}
        <TomTomCamera {...props} />
      </MapContainer>
      <TomTomLayerControls
        trafficVisible={trafficVisible}
        incidentsVisible={incidentsVisible}
        projectsVisible={props.visibility.projects}
        priorityRoadsOnly={priorityRoadsOnly}
        facilitiesVisible={props.visibility.facilities}
        coordinationVisible={coordinationVisible}
        trafficError={trafficError}
        onTrafficToggle={toggleTraffic}
        onIncidentsToggle={() => setIncidentsVisible((value) => !value)}
        onProjectsToggle={() => toggleVisibility('projects')}
        onPriorityRoadsToggle={() => setPriorityRoadsOnly((value) => !value)}
        onFacilitiesToggle={() => toggleVisibility('facilities')}
        onCoordinationToggle={() => setCoordinationVisible((value) => !value)}
      />
      <p className="tomtom-map__disclosure">خرائط وبيانات حركة © TomTom · هندسة راصد نموذجية لأغراض العرض</p>
      {!arabicViewAvailable ? <p className="tomtom-map__view-note">المنظور العربي غير متاح على الاشتراك الحالي؛ الخريطة الأساسية مستمرة.</p> : null}
    </div>
  )
}
