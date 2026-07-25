import { lazy, Suspense, useState } from 'react'

import { SchematicMap } from './SchematicMap'
import { isTomTomConfigured } from '../../lib/tomTomConfig'
import { mapProviderStatusLabelAr, type MapProviderStatus } from '../../lib/mapProviderStatus'
import type { DataProfile } from '../../lib/dataProfile'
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
import type { MunicipalMapMode, ProjectImpactZone, TomTomVisualLayerState } from '../../types/mapDecision'

const TomTomMap = lazy(() =>
  import('./TomTomMap').then((module) => ({ default: module.TomTomMap })),
)

export interface CoordinationMapContext {
  projects: readonly [ProjectGeoResponse, ProjectGeoResponse]
  labels: readonly [string, string]
  score?: number
  band?: string
}

interface MapViewProps {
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
  onRoadSelect: (road: RoadGeoResponse) => void
  onProjectSelect: (project: ProjectGeoResponse) => void
  onFacilitySelect: (facility: FacilityGeoResponse) => void
  onDistrictSelect: (district: DistrictGeoResponse) => void
  onVisibilityChange: (visibility: LayerVisibility) => void
  onTomTomLayersChange: (layers: TomTomVisualLayerState) => void
}

export function MapView(props: MapViewProps) {
  const configured = isTomTomConfigured()
  const [tomTomFailed, setTomTomFailed] = useState(false)
  const [tomTomLive, setTomTomLive] = useState(false)

  const status: MapProviderStatus = !configured
    ? 'schematic-config'
    : tomTomFailed
      ? 'schematic-error'
      : tomTomLive
        ? 'tomtom-live'
        : 'loading'

  const schematic = (
    <div className="h-full w-full" data-map-provider={status}>
      <SchematicMap
      roads={props.roads}
      projects={props.projects}
      facilities={props.facilities}
      districts={props.districts}
      uriByRoadId={props.uriByRoadId}
      uiiByProjectId={props.uiiByProjectId}
      visibility={props.visibility}
      selection={props.selection}
      focusRoadId={props.focusRoadId}
      coordinationContext={props.coordinationContext}
      relatedProjects={props.relatedProjects}
      relatedFacilities={props.relatedFacilities}
      onRoadSelect={props.onRoadSelect}
      onProjectSelect={props.onProjectSelect}
      onFacilitySelect={props.onFacilitySelect}
      onDistrictSelect={props.onDistrictSelect}
      />
      <p className="tomtom-map__status">{mapProviderStatusLabelAr(status)}</p>
    </div>
  )

  if (!configured || tomTomFailed) return schematic

  return (
    <Suspense fallback={schematic}>
      <TomTomMap
        {...props}
        onFatalError={() => setTomTomFailed(true)}
        onProviderReady={() => setTomTomLive(true)}
      />
    </Suspense>
  )
}
