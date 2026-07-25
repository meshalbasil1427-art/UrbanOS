const TOMTOM_API_KEY = import.meta.env.VITE_TOMTOM_API_KEY?.trim() ?? ''
const TOMTOM_ENABLED = import.meta.env.VITE_TOMTOM_ENABLED?.trim().toLowerCase()

export function isTomTomConfigured(): boolean {
  return import.meta.env.MODE !== 'test' && TOMTOM_API_KEY.length > 0 && TOMTOM_ENABLED !== 'false'
}

export function getTomTomApiKey(): string {
  return TOMTOM_API_KEY
}

export function tomTomBaseTileUrl(includeArabicView = true): string {
  const geopoliticalView = includeArabicView ? '&geopoliticalView=Arabic' : ''
  // Riyadh Light: the nearest supported light Orbis base style. The RASED
  // overlays and light UI are designed to sit on this warm, low-contrast base.
  return `https://api.tomtom.com/maps/orbis/display/raster/tile/{z}/{x}/{y}?apiVersion=2&style=street-light&tileSize=256${geopoliticalView}&key=${encodeURIComponent(TOMTOM_API_KEY)}`
}

export function tomTomFlowTileUrl(): string {
  // Optional (off by default) live-flow overlay drawn on transparent tiles.
  // `relative` is not a supported Orbis v2 traffic-flow raster style; `light`
  // is the supported style that reads correctly over the light base.
  return `https://api.tomtom.com/maps/orbis/traffic/flow/raster/tile/{z}/{x}/{y}?apiVersion=2&style=light&tileSize=256&key=${encodeURIComponent(TOMTOM_API_KEY)}`
}

export function tomTomIncidentTileUrl(): string {
  // Off by default; incident icons carry their own semantic color. The
  // verified style value is retained rather than risk an invalid style param.
  return `https://api.tomtom.com/maps/orbis/traffic/incidents/raster/tile/{z}/{x}/{y}?apiVersion=2&style=dark&tileSize=256&key=${encodeURIComponent(TOMTOM_API_KEY)}`
}
