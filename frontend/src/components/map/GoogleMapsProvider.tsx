import type { ReactNode } from 'react'
import { APIProvider } from '@vis.gl/react-google-maps'

import {
  isGoogleMapsConfigured,
  readGoogleMapsConfig,
} from '../../lib/googleMapsConfig'
import { MapConfigMissing } from './MapConfigMissing'

interface GoogleMapsProviderProps {
  children: ReactNode
}

/**
 * Single Google Maps API load boundary.
 * Renders the Arabic configuration state when key or mapId is missing.
 */
export function GoogleMapsProvider({ children }: GoogleMapsProviderProps) {
  const config = readGoogleMapsConfig()

  if (!isGoogleMapsConfigured(config)) {
    return <MapConfigMissing />
  }

  return (
    <APIProvider apiKey={config.apiKey} language="ar" region="SA">
      {children}
    </APIProvider>
  )
}
