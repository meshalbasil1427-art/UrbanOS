import type { LayerVisibility } from '../components/ui/LayerToggle'
import type { CockpitLayer } from './cockpitUrlState'

export const DEFAULT_LAYER_VISIBILITY: LayerVisibility = {
  roads: true,
  projects: true,
  facilities: true,
  districts: false,
}

const VISIBILITY_KEYS: CockpitLayer[] = [
  'roads',
  'projects',
  'facilities',
  'districts',
]

export function visibilityFromUrl(
  layers: CockpitLayer[] | null,
): LayerVisibility {
  if (layers === null) return DEFAULT_LAYER_VISIBILITY
  const enabled = new Set(layers)
  return {
    roads: enabled.has('roads'),
    projects: enabled.has('projects'),
    facilities: enabled.has('facilities'),
    districts: enabled.has('districts'),
  }
}

export function layersFromVisibility(
  visibility: LayerVisibility,
): CockpitLayer[] | null {
  if (
    VISIBILITY_KEYS.every(
      (key) => visibility[key] === DEFAULT_LAYER_VISIBILITY[key],
    )
  ) {
    return null
  }
  return VISIBILITY_KEYS.filter((key) => visibility[key])
}
