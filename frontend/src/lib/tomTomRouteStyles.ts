const ROUTE_COLORS = ['#347563', '#5277a8', '#c9ae7c'] as const

export function tomTomRouteColor(index: number): string {
  return ROUTE_COLORS[index] ?? ROUTE_COLORS[ROUTE_COLORS.length - 1]
}

export function tomTomRouteDash(index: number): string | undefined {
  return index === 0 ? undefined : '8 8'
}
