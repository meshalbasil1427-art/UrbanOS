/**
 * Minimal inline SVG icon set for the navigation rail / mobile tab bar and
 * map controls. Hand-drawn line icons (stroke-based, 20x20 viewBox) to
 * match the existing brand mark's line-art style — deliberately avoids
 * adding an icon-library dependency for five glyphs.
 */
import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

const base: IconProps = {
  viewBox: '0 0 20 20',
  width: 20,
  height: 20,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
}

export function OverviewIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <rect x="2.5" y="2.5" width="6.2" height="6.2" rx="1.4" />
      <rect x="11.3" y="2.5" width="6.2" height="6.2" rx="1.4" />
      <rect x="2.5" y="11.3" width="6.2" height="6.2" rx="1.4" />
      <rect x="11.3" y="11.3" width="6.2" height="6.2" rx="1.4" />
    </svg>
  )
}

export function RoadFileIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M7.2 2.5 4 17.5" />
      <path d="M12.8 2.5 16 17.5" />
      <path d="M10 4v2.2M10 8.9v2.2M10 13.8V16" />
    </svg>
  )
}

export function ConflictsIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <circle cx="7.3" cy="7.3" r="4.3" />
      <circle cx="12.7" cy="12.7" r="4.3" />
    </svg>
  )
}

export function TrafficImpactIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M3 15.5V11" />
      <path d="M7.7 15.5V7.2" />
      <path d="M12.3 15.5V9.6" />
      <path d="M17 15.5V3.5" />
    </svg>
  )
}

export function MapIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M3 4.6 7.3 3l5.4 1.7L17 3v12.4l-4.3 1.6-5.4-1.7L3 17V4.6Z" />
      <path d="M7.3 3v12.7M12.7 4.7v12.6" />
    </svg>
  )
}

export function ReadinessIcon(props: IconProps) {
  return <svg {...base} {...props}><path d="M4 10.5 8 14l8-9" /><path d="M3 3h14v14H3z" /></svg>
}

export function RecenterIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <circle cx="10" cy="10" r="2.1" />
      <path d="M10 2.5v3M10 14.5v3M17.5 10h-3M5.5 10h-3" />
    </svg>
  )
}

export function FullscreenEnterIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M7 3H3v4M13 3h4v4M3 13v4h4M17 13v4h-4" />
    </svg>
  )
}

export function FullscreenExitIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 8V4h4M16 8V4h-4M4 12v4h4M16 12v4h-4" />
    </svg>
  )
}

export const NAV_ICONS = {
  overview: OverviewIcon,
  roadFile: RoadFileIcon,
  conflicts: ConflictsIcon,
  trafficImpact: TrafficImpactIcon,
  readiness: ReadinessIcon,
  map: MapIcon,
} as const
