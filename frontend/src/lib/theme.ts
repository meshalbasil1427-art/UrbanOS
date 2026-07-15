/**
 * Bridge between CSS custom properties (styles/tokens.css) and JS/TS
 * consumers that cannot use `var(--x)` directly — namely the Google Maps
 * JS API, which expects literal color strings for `Polyline`/`Polygon`
 * options (unlike `AdvancedMarker`, which renders real DOM and can use
 * CSS classes directly).
 *
 * Reading the computed value keeps a single source of truth: change a
 * token in `tokens.css` and every map layer picks it up automatically,
 * with no literal hex duplicated in TypeScript.
 */
export function getRasedToken(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim()
  return value || fallback
}
