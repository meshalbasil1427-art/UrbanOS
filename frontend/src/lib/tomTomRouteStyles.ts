const ROUTE_COLORS = ['#a8ff60', '#8f7cff', '#ffd166'] as const

export function tomTomRouteColor(index: number): string {
  return ROUTE_COLORS[index] ?? ROUTE_COLORS[ROUTE_COLORS.length - 1]
}

export function tomTomRouteDash(index: number): string | undefined {
  return index === 0 ? undefined : '8 8'
}
