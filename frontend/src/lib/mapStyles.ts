import { getRasedToken } from './theme'

/**
 * All colors below are read from the canonical `--rased-*` CSS custom
 * properties (styles/tokens.css) at module-load time, with a literal
 * fallback matching the token's current value for non-browser contexts
 * (e.g. a future test runner without a mounted stylesheet). This keeps
 * the Maps-JS-API layer (which needs literal color strings, not
 * `var(--x)`) in sync with the design tokens instead of duplicating hex
 * values by hand.
 */

/** URI severity accents for badges — semantic status colors on light surfaces. */
export const URI_BAND_COLORS: Record<string, string> = {
  Critical: getRasedToken('--rased-status-critical', '#e3544a'),
  Poor: getRasedToken('--rased-warning', '#e49a24'),
  Fair: getRasedToken('--rased-interactive', '#438b75'),
  Good: getRasedToken('--rased-success', '#3e8b70'),
  Excellent: getRasedToken('--rased-accent-primary', '#347563'),
}

/** UII band accent colors for chips — semantic status colors. */
export const UII_BAND_COLORS: Record<string, string> = {
  Low: getRasedToken('--rased-text-muted', '#9a9f9b'),
  Moderate: getRasedToken('--rased-interactive', '#438b75'),
  High: getRasedToken('--rased-warning', '#e49a24'),
  Severe: getRasedToken('--rased-status-critical', '#e3544a'),
  Critical: getRasedToken('--status-critical', '#b93e3a'),
}

export const URI_BAND_ORDER = [
  'Critical',
  'Poor',
  'Fair',
  'Good',
  'Excellent',
] as const

export const UII_BAND_ORDER = [
  'Low',
  'Moderate',
  'High',
  'Severe',
  'Critical',
] as const

export const ROAD_DEFAULT_COLOR = getRasedToken('--rased-road-stable', '#347563')
export const ROAD_SELECTED_COLOR = getRasedToken('--rased-road-selected', '#1f4e42')
export const ROAD_HOVER_COLOR = getRasedToken('--rased-accent-hover', '#2b6555')
export const NEUTRAL_ROAD_COLOR = ROAD_DEFAULT_COLOR
/** Project context accent — relationship purple, distinct from road green / facility green. */
export const PROJECT_COLOR = getRasedToken('--rased-project', '#7868a6')
export const NEUTRAL_PROJECT_COLOR = PROJECT_COLOR
export const SELECTION_GLOW = 'rgba(52, 117, 99, 0.4)'
/** Facility context accent — interactive green with a white outline on the light map. */
export const FACILITY_COLOR = getRasedToken('--rased-facility', '#438b75')
export const FACILITY_STROKE = '#ffffff'
export const DISTRICT_COLOR = 'rgba(82, 119, 168, 0.08)'
export const DISTRICT_STROKE = 'rgba(82, 119, 168, 0.55)'
export const SELECTION_HIGHLIGHT = getRasedToken('--rased-accent-primary', '#347563')

export function isElevatedUiiBand(band: string | undefined): boolean {
  return band === 'High' || band === 'Severe' || band === 'Critical'
}

export function isSevereUiiBand(band: string | undefined): boolean {
  return band === 'Severe' || band === 'Critical'
}

export function isPriorityUriBand(band: string | undefined): boolean {
  return band === 'Critical' || band === 'Poor'
}

export function roadLineWeight(
  isSelected: boolean,
  isHovered: boolean,
): number {
  if (isSelected) return 9
  if (isHovered) return 6
  return 4.5
}

export function roadStrokeColor(
  isSelected: boolean,
  isHovered: boolean,
): string {
  if (isSelected) return ROAD_SELECTED_COLOR
  if (isHovered) return ROAD_HOVER_COLOR
  return ROAD_DEFAULT_COLOR
}

export function projectMarkerRadius(
  band: string | undefined,
  isSelected: boolean,
  isHovered: boolean,
): number {
  let radius = isElevatedUiiBand(band) ? 9 : 7
  if (isHovered) radius += 1
  if (isSelected) radius += 2
  return radius
}

export function projectMarkerStrokeWeight(
  band: string | undefined,
  isSelected: boolean,
): number {
  if (isSelected) return 3
  if (isElevatedUiiBand(band)) return 2.5
  return 2
}

export function projectMarkerFillOpacity(band: string | undefined): number {
  if (isElevatedUiiBand(band)) return 0.98
  return 0.88
}

export function uriBandColor(band: string | undefined): string {
  if (!band) return '#9a9f9b'
  return URI_BAND_COLORS[band] ?? '#9a9f9b'
}

export function uiiBandColor(band: string | undefined): string {
  if (!band) return '#9a9f9b'
  return UII_BAND_COLORS[band] ?? '#9a9f9b'
}

export function uriBandBadgeStyle(band: string | undefined): {
  backgroundColor: string
} {
  return { backgroundColor: uriBandColor(band) }
}

export function uiiBandBadgeStyle(band: string | undefined): {
  backgroundColor: string
} {
  return { backgroundColor: uiiBandColor(band) }
}

export function flagBadgeClass(flagType: string): string {
  if (flagType === 'NormalMonitoringFlag') {
    return 'border border-[#e5e0d7] bg-[#f2eee6] text-[#6f7975]'
  }
  if (flagType.includes('Coordination')) {
    return 'border border-[#c3d0e2] bg-[#eef2f8] text-[#5277a8]'
  }
  if (flagType.includes('Traffic')) {
    return 'border border-[#f1d6a5] bg-[#fff6e6] text-[#a76812]'
  }
  if (flagType.includes('Fragile')) {
    return 'border border-[#f1c4bf] bg-[#fff0ee] text-[#b93e3a]'
  }
  if (flagType.includes('Monitoring')) {
    return 'border border-[#c9d9d3] bg-[#e7f1ed] text-[#347563]'
  }
  return 'border border-[#e5e0d7] bg-[#f2eee6] text-[#1e2925]'
}
