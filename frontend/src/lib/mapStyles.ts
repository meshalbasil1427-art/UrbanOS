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

/** URI severity accents for badges — roads themselves use the blue command palette. */
export const URI_BAND_COLORS: Record<string, string> = {
  Critical: getRasedToken('--rased-status-critical', '#ff5b68'),
  Poor: getRasedToken('--rased-warning', '#ffb347'),
  Fair: getRasedToken('--rased-interactive-bright', '#47a7ff'),
  Good: getRasedToken('--rased-success', '#38d996'),
  Excellent: getRasedToken('--rased-accent-primary', '#4bd4ff'),
}

/** UII band accent colors for chips — markers stay blue. */
export const UII_BAND_COLORS: Record<string, string> = {
  Low: getRasedToken('--rased-text-muted', '#90a7c7'),
  Moderate: getRasedToken('--rased-interactive-bright', '#47a7ff'),
  High: getRasedToken('--rased-warning', '#ffb347'),
  Severe: getRasedToken('--rased-status-critical', '#ff5b68'),
  Critical: getRasedToken('--rased-status-critical', '#ff5b68'),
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

export const ROAD_DEFAULT_COLOR = 'rgba(71, 167, 255, 0.55)'
export const ROAD_SELECTED_COLOR = getRasedToken('--rased-road-selected', '#4bd4ff')
export const ROAD_HOVER_COLOR = getRasedToken('--rased-interactive-bright', '#47a7ff')
export const NEUTRAL_ROAD_COLOR = ROAD_DEFAULT_COLOR
/** Project context accent (Phase 3) — distinct from the blue road/facility palette. */
export const PROJECT_COLOR = getRasedToken('--rased-project', '#a98bff')
export const NEUTRAL_PROJECT_COLOR = PROJECT_COLOR
export const SELECTION_GLOW = 'rgba(75, 212, 255, 0.45)'
/** Facility context accent (Phase 3) — light neutral, distinct from roads/projects. */
export const FACILITY_COLOR = getRasedToken('--rased-facility', '#d8e3f5')
export const FACILITY_STROKE = getRasedToken('--rased-accent-primary', '#4bd4ff')
export const DISTRICT_COLOR = 'rgba(35, 136, 255, 0.08)'
export const DISTRICT_STROKE = 'rgba(71, 167, 255, 0.55)'
export const SELECTION_HIGHLIGHT = getRasedToken('--rased-accent-primary', '#4bd4ff')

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
  if (!band) return '#90a7c7'
  return URI_BAND_COLORS[band] ?? '#90a7c7'
}

export function uiiBandColor(band: string | undefined): string {
  if (!band) return '#90a7c7'
  return UII_BAND_COLORS[band] ?? '#90a7c7'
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
    return 'border border-[rgba(64,130,230,0.35)] bg-[rgba(11,24,48,0.9)] text-[#90a7c7]'
  }
  if (flagType.includes('Coordination')) {
    return 'border border-[rgba(75,212,255,0.45)] bg-[rgba(35,136,255,0.16)] text-[#4bd4ff]'
  }
  if (flagType.includes('Traffic')) {
    return 'border border-[rgba(255,179,71,0.45)] bg-[rgba(255,179,71,0.12)] text-[#ffb347]'
  }
  if (flagType.includes('Fragile')) {
    return 'border border-[rgba(255,91,104,0.45)] bg-[rgba(255,91,104,0.12)] text-[#ff5b68]'
  }
  if (flagType.includes('Monitoring')) {
    return 'border border-[rgba(71,167,255,0.45)] bg-[rgba(35,136,255,0.14)] text-[#47a7ff]'
  }
  return 'border border-[rgba(64,130,230,0.35)] bg-[rgba(11,24,48,0.9)] text-[#f4f8ff]'
}
