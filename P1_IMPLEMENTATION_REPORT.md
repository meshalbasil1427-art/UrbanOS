# P1 Implementation Report — Hotfix + Jury Experience + Desktop Resilience

**Batch:** P0-D Hotfix + P1 Jury Experience and Desktop Resilience
**Starting SHA:** `aa80b8f91e1e537ae9527d87fef61d597912dcd2` (verified clean before work began)
**Branch:** `claude/verify-starting-commit-1d5nu8`
**Profile / reference date used for all runtime verification:** `extended_demo`, 2025-06-15

## Commits

1. `ba21871` — `fix(p0-d): use supported TomTom Orbis traffic style`
2. `3601dbc` — `feat(p1): improve jury journey and decision explainability`
3. `1222c92` — `fix(p1): harden desktop layouts and failure states`

## Phase 0 — Baseline

Ran before any change:

- Backend: `python3 -m pytest -q` from `backend/` → **296 passed**.
- Frontend: `npm run test` → **114 passed**; `npm run typecheck:app` and
  `typecheck:node` → clean; `npm run lint` → 6 pre-existing
  only-export-components warnings, 0 errors; `npm run build` → passed.

All matched the batch's stated expected baseline exactly. No blocker found;
proceeded to Phase 1.

## Phase 1 — P0-D TomTom Traffic Hotfix

**Defect confirmed by code inspection:** `frontend/src/lib/tomTomConfig.ts`
built the Orbis v2 traffic-flow raster tile URL with `style=relative`,
which TomTom's current Orbis v2 flow endpoint rejects with HTTP 400.

**Fix:** changed only the style parameter to `style=light` in
`tomTomFlowTileUrl()`. Endpoint, `apiVersion=2`, `tileSize=256`, base-map
style (`street-light`), and incident-layer style (`dark`) were left
untouched — confirmed by diff and by a new test asserting each of those
values explicitly.

**Tests added:**
- `frontend/src/lib/tomTomConfig.test.ts` — asserts the flow URL contains
  `style=light`, does not contain `style=relative`, contains
  `apiVersion=2` and `tileSize=256`, and targets the existing endpoint;
  also asserts the base-map and incident URLs are unchanged.
- `frontend/src/components/map/TomTomLayerControls.test.tsx` — asserts the
  existing truthful warning (`تعذر تحميل طبقة الحركة؛ الخريطة الأساسية
  مستمرة.`) renders on a traffic-layer failure and that no such warning (or
  any "بيانات حية" claim) renders while the layer is healthy.

**Gate result:** all new tests pass (9/9); full frontend suite 123/123;
typecheck/lint/build clean; only the three intended files changed. TomTom
credential unavailable in this sandbox — **HTTP 200 runtime verification
against the live TomTom API is pending local smoke testing** (see the
handoff doc's "Local smoke tests still required" section).

## Phase 2 — P1 Jury Journey and Decision Clarity

### Browser audit (performed before any redesign, per the batch's own instruction)

Using Playwright against Chromium, driving the running dev server + a live
`extended_demo` backend, the complete six-step Judge Mode journey was
opened and inspected step by step, screenshotting each step.

**Finding 1 (critical, blocks the whole journey): direct `?mode=judge` deep
link almost always failed.** Traced with temporary debug logging: the
preflight effect in `App.tsx` gates on `mapData.loading` reaching `false`
as its signal that "the initial load has settled enough to evaluate
preflight." But `useMapData`'s geo-overview success handler called
`setLoading(false)` directly, in addition to (and ahead of) the shared
`pending`-countdown every other layer used — so `loading` went false as
soon as geo-overview alone resolved, before model-context, other layers,
or the separately-fetched P007/P008 coordination-pair request had settled.
The preflight then evaluated with `apiConnected: false` (other layers
still in flight), `runtimeProfile: null` (model-context not yet loaded),
and `coordinationPairAvailable: false` (pair fetch not yet resolved) — all
three failing simultaneously — and permanently stripped `mode=judge` from
the URL. This reproduced consistently in the sandbox (fast local network),
and would reproduce intermittently in production depending on relative
request timing. The in-app toggle button never exhibited this because a
judge clicking it mid-session does so well after all data has already
settled.

**Fix:** removed the redundant early `setLoading(false)` in the geo-overview
handler (the top-level render gate already keys off `!geo`, independent of
`loading`, so this was safe); and made the preflight effect explicitly wait
on `judgeCoordinationPair.loading` as well, since that fetch lives entirely
outside `useMapData`'s own load pass.

**Regression test added** (`App.test.tsx`): stages the `/api/uoi/pair`
mock response to resolve 40ms after every other endpoint, reproducing the
exact race. Verified to **fail** against the pre-fix code (confirmed by
temporarily reverting the fix and re-running) and **pass** after.

**Finding 2 (confirmed via the same audit, all six steps): the Judge
Journey Guide structurally obstructed the evidence it was meant to help
navigate.** As a `position: fixed` card up to 680px wide, docked
bottom-left (`inset-inline-end: 0.75rem`), it fully covered the left
evidence sidebar on every road/project/coordination step (hiding the
project list, "فتح تقييم ما قبل التنفيذ" button, impact-score cards) and
materially covered the pre-execution-assessment and
resident-communication-preview dialogs on steps 5–6.

**Fix:** redesigned into a compact, two-row, horizontally centered bar
(`min(700px, calc(100% - 3rem))`, ~100px tall instead of ~280px). The
current step's title is the single visually dominant element (larger,
bolder than every other label); the 6-item full-width jump-button grid
collapsed into small numbered dots; "التالي" is the one filled/primary
action, with "السابق" outline and "إنهاء الجولة" as a plain text link so
neither competes with it. Verified by re-capturing all six steps: the
sidebar is now fully visible on steps 1–4, and only a thin bottom sliver of
the assessment/resident dialogs is grazed on steps 5–6 (down from covering
their full middle section).

**Finding 3: recommendation explanation was terse.** The existing "لماذا
ظهرت هذه التوصية؟" section named a status per signal (e.g. "طريق منخفض
الموثوقية") without connecting it to why municipal action follows.

**Fix:** rewrote each line to connect the live score to its meaning and the
resulting action — e.g. "موثوقية الطريق 44 من 100 — دون عتبة الاعتماد
المطمئن، ولذلك تتطلب مراجعة بلدية..." — for road reliability, project
impact/timing, coordination/joint-review, related-project-count/execution
pressure, and live-TomTom traffic context (only rendered when evidence
actually resolved). All values are the live `readinessScore` /
`highestProjectImpact` / `topOpportunity` / `relatedProjects.length`
variables already in scope — no hardcoded score literal was introduced, no
confidence figure was invented.

**Finding 4: municipal responsibility path was already correct.**
`decisionLabels.ts` already maps `TrafficManagementReviewFlag`,
`CoordinationReviewFlag`, `FragileRoadImpactFlag`, and
`PublicCommunicationPriorityFlag` to concrete municipal review actions,
purely from decision flags, with no automatic assignment/approval/
scheduling implied. **No change was needed or made here.**

**Tests added:** 1 regression test for the deep-link race; 2 tests
asserting the strengthened explanation copy connects each runtime score to
its meaning/action and never invents a confidence figure; 1 test asserting
live-TomTom copy only appears when TomTom evidence is actually present.

**Gate result:** full frontend suite 126/126; typecheck/lint/build clean;
only the intended 7 files changed.

## Phase 3 — P1 Desktop Resilience

Viewport-tested at 1920×1080, 1440×900 (default), 1366×768, and 1280×720
using real browser viewports (not a scaled canvas).

**Finding:** no horizontal overflow or double scrolling at any of the four
sizes. However, the new compact Judge Guide (viewport-centered, correct at
1920/1440px) grazed the fixed-width left evidence sidebar below the map
workspace's own 1365px breakpoint (where its separate right-hand control
column collapses to single-column), and — after a first fix attempt that
anchored it to the physical right edge — also grazed the map legend's own
bottom-right corner box.

**Fix:** a `@media (max-width: 1366px)` rule repositions the guide toward
the map side with enough clearance to miss both the sidebar and the
legend, re-verified by re-capturing both 1366px and 1280px.

**Confirmed correct without changes (verified against the running app,
not assumed):**
- Retry buttons throughout the app call the same `mapData.reload` used for
  the initial load — retry genuinely refetches every layer, including
  model context.
- The SVG schematic fallback's provider-status text reads
  `وضع احتياطي — خريطة تخطيطية` and never `بيانات حية` (checked via DOM
  query against the live schematic render, in addition to the existing
  `mapProviderStatus.test.ts` unit coverage).
- Search, district/status/type filters, and layer-visibility toggles in
  the map workspace's control rail all function correctly at desktop
  widths (verified by expanding the rail and running a live search).
- Backend-down error state and post-retry recovery were verified live: a
  running backend was stopped, the app showed a truthful per-layer error
  list with no blank screen, the backend was restarted, and clicking
  "إعادة المحاولة" produced a fully recovered, "متصلة" state with no stale
  error text.

**Gate result:** full frontend suite 126/126; typecheck/lint/build clean;
only `frontend/src/index.css` changed.

## Final verification (after all three commits)

- Backend: `python3 -m pytest -q` → 296 passed (unchanged; no backend file
  touched in this batch).
- Frontend: `npm run test` → 126 passed; typecheck (app+node) clean; lint
  → same 6 pre-existing warnings, 0 new; `npm run build` → passed.
- `git diff --stat aa80b8f9...HEAD` → 10 files changed, 296 insertions(+),
  53 deletions(-) (excludes the new, untracked screenshot files, added in
  a separate documentation/evidence commit).

## Screenshots and browser evidence

See `docs/FINAL_JURY_SPRINT_HANDOFF.md` for the full scenario table and
screenshot index. All screenshots live in
`frontend/screenshots/p1-jury-desktop/`.

## Known limitations / deferred work / prohibited next actions

See the corresponding sections in `docs/FINAL_JURY_SPRINT_HANDOFF.md` —
not duplicated here to avoid drift between the two documents.
