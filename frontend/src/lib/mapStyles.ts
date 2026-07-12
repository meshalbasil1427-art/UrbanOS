/** URI band colors — keys match backend band strings exactly. */
export const URI_BAND_COLORS: Record<string, string> = {
  Critical: '#ef4444',
  Poor: '#f97316',
  Fair: '#eab308',
  Good: '#22c55e',
  Excellent: '#06b6d4',
}

/** UII band colors — keys match backend band strings exactly. */
export const UII_BAND_COLORS: Record<string, string> = {
  Low: '#94a3b8',
  Moderate: '#eab308',
  High: '#f97316',
  Severe: '#ef4444',
  Critical: '#b91c1c',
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

export const NEUTRAL_ROAD_COLOR = '#64748b'
export const NEUTRAL_PROJECT_COLOR = '#64748b'
export const SELECTION_GLOW = 'rgba(248, 250, 252, 0.45)'
export const FACILITY_COLOR = '#64748b'
export const FACILITY_STROKE = '#334155'
export const DISTRICT_COLOR = '#94a3b8'
export const DISTRICT_STROKE = '#475569'
export const SELECTION_HIGHLIGHT = '#f8fafc'

export function isElevatedUiiBand(band: string | undefined): boolean {
  return band === 'High' || band === 'Severe' || band === 'Critical'
}

export function roadLineWeight(
  isSelected: boolean,
  isHovered: boolean,
): number {
  if (isSelected) return 10
  if (isHovered) return 8
  return 7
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
  if (!band) return NEUTRAL_ROAD_COLOR
  return URI_BAND_COLORS[band] ?? NEUTRAL_ROAD_COLOR
}

export function uiiBandColor(band: string | undefined): string {
  if (!band) return NEUTRAL_PROJECT_COLOR
  return UII_BAND_COLORS[band] ?? NEUTRAL_PROJECT_COLOR
}

export function uriBandBadgeStyle(band: string | undefined): { backgroundColor: string } {
  return { backgroundColor: uriBandColor(band) }
}

export function uiiBandBadgeStyle(band: string | undefined): { backgroundColor: string } {
  return { backgroundColor: uiiBandColor(band) }
}

export function flagBadgeClass(flagType: string): string {
  if (flagType === 'NormalMonitoringFlag') {
    return 'bg-slate-700/90 text-slate-200 border border-slate-600'
  }
  if (flagType.includes('Coordination')) {
    return 'bg-violet-950/90 text-violet-200 border border-violet-700'
  }
  if (flagType.includes('Traffic')) {
    return 'bg-amber-950/90 text-amber-200 border border-amber-700'
  }
  if (flagType.includes('Fragile')) {
    return 'bg-red-950/90 text-red-200 border border-red-700'
  }
  if (flagType.includes('Communication')) {
    return 'bg-orange-950/90 text-orange-200 border border-orange-700'
  }
  if (flagType.includes('Monitoring')) {
    return 'bg-sky-950/90 text-sky-200 border border-sky-700'
  }
  return 'bg-slate-700/90 text-slate-200 border border-slate-600'
}
