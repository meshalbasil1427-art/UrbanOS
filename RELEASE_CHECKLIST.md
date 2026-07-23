# Rased / UrbanOS — Prompt 3 Release Checklist

Status recorded on 23 July 2026.

## Repository

- [x] Branch: `stage/prompt-3-final-product-freeze`
- [x] Product commits are coherent and contain no credential files.
- [x] Protected baseline profile, scoring contracts, URL contract, browser history, RTL, and SVG fallback remain intact.
- [x] `git diff --check` passes.
- [x] Existing `frontend/screenshots/full-product-audit/` remains untracked and untouched.
- [x] Final screenshots remain intentionally untracked because the complete PNG suite is approximately 30 MB.

## Environment and API

- [x] `extended_demo` verified: 20 roads, 55 projects, 36 facilities, 12 approximate districts.
- [x] API health and geographic overview return HTTP 200.
- [x] Canonical URI/UII/UOI endpoints were queried directly.
- [x] No `.env.local`, TomTom key, token, or secret is included.
- [x] TomTom evidence remains separate from Rased scoring.

## Automated validation

- [x] Frontend `npm run typecheck:app` passes.
- [x] Frontend `npm run typecheck:node` passes.
- [x] Frontend `npm run test` passes: 20 files, 86 tests.
- [x] Frontend `npm run lint` passes with six pre-existing Fast Refresh warnings.
- [x] Frontend `npm run build` passes.
- [x] Backend full pytest passes: 292 tests.
- [x] Targeted architecture, URI, UII, UOI, extended-profile, health, geographic, and spatial verification passes: 174 tests.
- [x] Test-order caveat recorded: the same targeted command without `test_architecture_hardening.py` first produced 166/167 passes because `test_full_uri_calculation_shape` expected a graph initialized by earlier suite setup. The full suite and the bootstrapped targeted suite pass.
- [x] URI, UII, UOI, extended-profile, API/health, geographic, and spatial coverage are included in the full suite.

## Performance and reliability

- [x] `/api/uoi/all`: 244.429 s before; 7.063 s final cold; 0.018 s final warm.
- [x] The ordinary map path no longer requests the full UOI batch.
- [x] Focused pair/candidate loading and backend memoization preserve scores.
- [x] Partial live-evidence failure has an explicit state and does not crash the decision case.
- [x] TomTom manual refresh and freshness/source labels remain available.
- [x] Keyless schematic fallback verified.

## Browser and UX

- [x] Desktop surfaces reviewed at 1440×900; layout behavior also checked at 1920×1080 and 1366×768.
- [x] Mobile case summary verified at 390×844.
- [x] Canonical deep links restore R003, P007/P008, and P031.
- [x] Back/forward and refresh contracts are covered by tests and exercised during review.
- [x] Judge mode and reset are URL-backed and verified.
- [x] Keyboard semantics, visible focus, skip link, labeled dialogs, and disabled prototype actions retained.
- [x] Arabic RTL remains the product default.
- [x] Print action invokes structured RTL content; no screenshot-based report is used.

## Truth and delivery

- [x] Canonical values are consistent in API, map drawer, assessment, documentation, and final screenshots.
- [x] No user-visible `Extended Demo` entity name appears in the canonical map, communication, or assessment screenshots.
- [x] Approximate R013 and seven other derived road lines are hidden; disclosure remains visible.
- [x] Resident message is Arabic and sending is disabled.
- [x] National Address is labeled as future integration.
- [x] Approval remains human and unavailable in the prototype.
- [x] 34 final screenshots exist with verified PNG signatures.
- [x] Demo runbook and failure recovery are documented.

## Conditions before any production pilot

- [ ] Connect authoritative municipal project and GIS data.
- [ ] Calibrate impact zones and validate decision thresholds with municipal staff.
- [ ] Add identity, authorization, audit logging, privacy governance, and organizational workflows.
- [ ] Complete security, load, accessibility, and field acceptance testing in the target environment.
