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
  return `https://api.tomtom.com/maps/orbis/display/raster/tile/{z}/{x}/{y}?apiVersion=2&style=street-dark&tileSize=256${geopoliticalView}&key=${encodeURIComponent(TOMTOM_API_KEY)}`
}

export function tomTomFlowTileUrl(): string {
  return `https://api.tomtom.com/maps/orbis/traffic/flow/raster/tile/{z}/{x}/{y}?apiVersion=2&style=dark&tileSize=256&key=${encodeURIComponent(TOMTOM_API_KEY)}`
}

export function tomTomIncidentTileUrl(): string {
  return `https://api.tomtom.com/maps/orbis/traffic/incidents/raster/tile/{z}/{x}/{y}?apiVersion=2&style=dark&tileSize=256&key=${encodeURIComponent(TOMTOM_API_KEY)}`
}
