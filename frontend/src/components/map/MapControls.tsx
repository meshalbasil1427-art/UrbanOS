import { useEffect, useState } from 'react'
import type { RefObject } from 'react'

import { IconButton } from '../ui/IconButton'
import { FullscreenEnterIcon, FullscreenExitIcon, RecenterIcon } from '../layout/NavIcons'

interface MapControlsProps {
  /** Element to place into fullscreen — the whole map stage, not just the canvas. */
  containerRef: RefObject<HTMLElement | null>
  onRecenter: () => void
}

/**
 * Application-controlled map chrome: recenter (re-fits the protected camera
 * to the full coverage overview via the existing `overviewToken` mechanism)
 * and fullscreen (native Fullscreen API on the map stage container). Neither
 * touches `MapCameraController`'s fit/zoom logic — recenter only requests
 * the same overview re-fit the "reset view" action already triggers.
 */
export function MapControls({ containerRef, onRecenter }: MapControlsProps) {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [fullscreenSupported, setFullscreenSupported] = useState(false)

  useEffect(() => {
    setFullscreenSupported(
      typeof document !== 'undefined' && document.fullscreenEnabled === true,
    )
    const handleChange = () => setIsFullscreen(document.fullscreenElement != null)
    document.addEventListener('fullscreenchange', handleChange)
    return () => document.removeEventListener('fullscreenchange', handleChange)
  }, [])

  const toggleFullscreen = () => {
    const node = containerRef.current
    if (!node) return
    if (document.fullscreenElement) {
      void document.exitFullscreen()
    } else {
      node.requestFullscreen?.().catch(() => {
        /* Fullscreen can be denied by the browser — no-op, control stays available. */
      })
    }
  }

  return (
    <div className="map-controls">
      <IconButton
        aria-label="إعادة توسيط الخريطة على كل البيانات"
        icon={<RecenterIcon />}
        onClick={onRecenter}
        className="map-controls__btn"
      />
      {fullscreenSupported ? (
        <IconButton
          aria-label={isFullscreen ? 'إنهاء وضع ملء الشاشة' : 'عرض الخريطة بملء الشاشة'}
          pressed={isFullscreen}
          icon={isFullscreen ? <FullscreenExitIcon /> : <FullscreenEnterIcon />}
          onClick={toggleFullscreen}
          className="map-controls__btn"
        />
      ) : null}
    </div>
  )
}
