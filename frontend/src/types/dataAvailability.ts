export const INITIAL_DATA_LAYERS = [
  'geo',
  'uri',
  'uii',
  'projects',
  'facilities',
  'complaints',
  'roads',
  'roadAdjacency',
  'traffic',
] as const

export type InitialDataLayer = (typeof INITIAL_DATA_LAYERS)[number]
export type LayerAvailabilityStatus = 'loading' | 'available' | 'unavailable'
export type SystemAvailabilityStatus =
  | 'loading'
  | 'available'
  | 'partial'
  | 'unavailable'

export type LayerAvailabilityMap = Record<
  InitialDataLayer,
  LayerAvailabilityStatus
>

export interface DataAvailability {
  overall: SystemAvailabilityStatus
  layers: LayerAvailabilityMap
  unavailableLayers: InitialDataLayer[]
}

export function createLayerAvailability(
  status: LayerAvailabilityStatus = 'loading',
): LayerAvailabilityMap {
  return Object.fromEntries(
    INITIAL_DATA_LAYERS.map((layer) => [layer, status]),
  ) as LayerAvailabilityMap
}

export function summarizeDataAvailability(
  layers: LayerAvailabilityMap,
): DataAvailability {
  const statuses = INITIAL_DATA_LAYERS.map((layer) => layers[layer])
  const unavailableLayers = INITIAL_DATA_LAYERS.filter(
    (layer) => layers[layer] === 'unavailable',
  )

  let overall: SystemAvailabilityStatus
  if (statuses.every((status) => status === 'available')) {
    overall = 'available'
  } else if (statuses.some((status) => status === 'available')) {
    overall = 'partial'
  } else if (statuses.some((status) => status === 'loading')) {
    overall = 'loading'
  } else {
    overall = 'unavailable'
  }

  return { overall, layers, unavailableLayers }
}
