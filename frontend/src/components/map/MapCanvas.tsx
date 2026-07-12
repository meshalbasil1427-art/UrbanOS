import type { ReactNode } from 'react'
import { Map } from '@vis.gl/react-google-maps'

import {
  RIYADH_DEFAULT_ZOOM,
  RIYADH_FALLBACK_CENTER,
} from '../../lib/geoUtils'
import { requireGoogleMapsMapId } from '../../lib/googleMapsConfig'

interface MapCanvasProps {
  children?: ReactNode
  className?: string
}

/**
 * Main Google Map canvas — restrained controls, full workspace height.
 * mapId comes only from VITE_GOOGLE_MAPS_MAP_ID (no demo fallback).
 */
export function MapCanvas({ children, className }: MapCanvasProps) {
  const mapId = requireGoogleMapsMapId()

  return (
    <Map
      className={className ?? 'h-full w-full'}
      mapId={mapId}
      defaultCenter={RIYADH_FALLBACK_CENTER}
      defaultZoom={RIYADH_DEFAULT_ZOOM}
      gestureHandling="greedy"
      disableDefaultUI={false}
      mapTypeControl={false}
      streetViewControl={false}
      fullscreenControl={false}
      zoomControl
      clickableIcons={false}
    >
      {children}
    </Map>
  )
}
