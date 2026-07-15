/**
 * Shared responsive breakpoints.
 *
 * CSS custom properties cannot be used inside `@media` conditions, so the
 * canonical values live here in JS/TS and are mirrored as documentation
 * comments wherever an equivalent literal appears in CSS.
 *
 * Phase 1 note: this module is not yet imported anywhere. It centralizes
 * the breakpoint values already hardcoded today (e.g. the 1366px/1400px
 * checks in `MapEvidenceView`) so that Phase 2+ shell/map work can adopt
 * one source of truth instead of repeating literals. Introducing it now,
 * unused, avoids touching major screens during the foundations phase
 * while still giving later phases a ready primitive.
 */

export const RASED_BREAKPOINTS = {
  mobileSm: 390,
  mobile: 430,
  tablet: 768,
  laptop: 1024,
  desktop: 1280,
  desktopLg: 1440,
  /** Control-rail / decision-drawer auto-collapse threshold (existing behavior). */
  railCollapse: 1366,
  railAutoExpand: 1400,
} as const

export type RasedBreakpoint = keyof typeof RASED_BREAKPOINTS
