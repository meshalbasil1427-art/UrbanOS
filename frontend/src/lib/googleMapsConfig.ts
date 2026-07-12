/** Google Maps configuration boundary — never log or expose real values. */

export interface GoogleMapsConfig {
  apiKey: string
  mapId: string
}

export function readGoogleMapsConfig(): GoogleMapsConfig {
  return {
    apiKey: (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ?? '',
    mapId: (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID as string | undefined)?.trim() ?? '',
  }
}

export function isGoogleMapsConfigured(config: GoogleMapsConfig = readGoogleMapsConfig()): boolean {
  return Boolean(config.apiKey && config.mapId)
}

export function requireGoogleMapsMapId(): string {
  return readGoogleMapsConfig().mapId
}
