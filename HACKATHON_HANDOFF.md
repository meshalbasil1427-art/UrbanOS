# Rased / راصد — Hackathon Sprint Handoff

Checkpoint for continuation by another agent (Codex). Preserve all existing work.

## Git state
- **Branch:** `stage/hackathon-final-sprint`
- **HEAD:** `e6a86dd` (`feat(frontend): make fragile priority roads lead in the schematic map`)
- **Base before sprint:** `b14f0fd` (Stage 2 — canonical cockpit routing). Protected baseline commits: `0fae2bc` (Stage 0 scoring/contracts), `580841f` (Stage 1 contracts), `b14f0fd` (Stage 2 routing). **Do not rewrite these.**
- Sprint commits added on this branch:
  1. `54815d2` — resilient schematic map fallback + updated App regression tests
  2. `e6a86dd` — fragile priority roads lead visually in the schematic map

## Original sprint objective
Turn the working prototype into a polished, judge-ready **municipal decision cockpit** for the challenge *"impact of infrastructure projects on traffic flow"*, while preserving the verified backend, scoring contracts (URI/UII/UOI), routing contracts, and tests. Arabic-first, RTL, map-centric. No fake AI/ML, no invented data, no fake auth/optimization.

## What was inspected (minimal)
- `frontend/src/App.tsx`, `components/layout/ProductShell.tsx`
- `components/views/MapEvidenceView.tsx` (the map workspace)
- `components/panels/DecisionDrawer.tsx`, `panels/BeforeYouDigPanel.tsx`
- `components/map/` (MapView, MapCanvas, GoogleMapsProvider, MapConfigMissing, RoadLayer)
- `lib/geoUtils.ts`, `lib/geoGeometry.ts`, `lib/mapStyles.ts`, `lib/googleMapsConfig.ts`
- `src/index.css` + `src/styles/{tokens,typography,motion,primitives}.css`
- `src/types/api.ts`, `.env.local` / `.env.example`, `App.test.tsx`
- Ran the app live in-browser at 375 / 1440 / 1920 widths.

## Key finding driving the work
The design system, golden-path views, decision drawer, coordination (UOI), and Before-You-Dig are already mature and working. **The one critical demo blocker:** no Google Maps API key/mapId is configured (`.env.local` only sets `VITE_API_BASE_URL` → deployed backend). The map-centric product rendered a dead "Google Maps config missing" placeholder in the center.

## What was changed
1. **New `frontend/src/components/map/SchematicMap.tsx`** — an SVG schematic map that renders the **real** road/project/facility/district geometry from the backend using an equirectangular projection, with full parity to the Google map: click-to-select, road hover tooltip, selected/priority/dimmed states, related-entity dimming when a road is focused, severe-project badge. Labelled "عرض تخطيطي" (honest — not a satellite/street basemap). Empty-data state handled.
2. **`MapView.tsx`** — when `isGoogleMapsConfigured()` is false, render `<SchematicMap>` instead of the Google provider tree. When a key IS present, behavior is unchanged.
3. **`src/index.css`** — added `.schematic-map`, `.schematic-map__svg`, `.schematic-map__badge`, `.schematic-map__tooltip` styles (uses existing `--rased-*` tokens).
4. **`SchematicMap.tsx`** (2nd commit) — fragile/priority (Critical/Poor URI) roads render with band color + subtle underglow so "which road needs attention" reads in the neutral state.
5. **`src/App.test.tsx`** — updated 5 assertions that used the old "Google config missing" text as a proxy for the map being present; now assert the schematic map markers (`عرض تخطيطي` / no-data text).
6. **`.claude/launch.json`** — added so the dev server can be launched by the preview tooling (dev-only, harmless).

### Files modified / added
- `frontend/src/components/map/SchematicMap.tsx` (new)
- `frontend/src/components/map/MapView.tsx`
- `frontend/src/index.css`
- `frontend/src/App.test.tsx`
- `.claude/launch.json` (new)
- `frontend/screenshots/` — still untracked, unchanged (do not commit unless adding real demo screenshots)

## Features completed this sprint
- Resilient, interactive, on-brand map center that works **without** a Google Maps key — the entire golden path (overview → select → impact → coordination → Before You Dig) is now demoable anywhere.
- Fragile roads visually lead in the neutral overview.
- Verified live across desktop (1440/1920) and mobile (375) — no breakage.

## Work still incomplete / opportunities (not started)
- **Overview page (`StageOverviewView`)** has ~4 equal-weight cards; brief wants one insight to visually lead. Map is the front door, so this is secondary.
- Before-You-Dig modal is functional but visually plain; could be elevated (it is called out as a key demo moment).
- Optional: camera "fly-to-selection" zoom in the schematic (currently highlights in place, no zoom — deliberate for robustness).

## Exact next implementation steps (priority order)
1. **(P1) Elevate `BeforeYouDigPanel.tsx`** — make road readiness the visual lead (large reliability status + colored band), then projects/facilities/coordination as supporting evidence. Keep it read-only; the final "propose for approval" button must stay disabled (no fake write-back).
2. **(P1) Overview hierarchy** in `components/views/StageOverviewView.tsx` — promote a single lead insight ("مشاريع تتطلب مراجعة قبل التنفيذ") above the equal card grid.
3. **(P2) Demo screenshots** into `frontend/screenshots/` at 1440–1920 for the deck.

## Current visual direction
Dark Saudi-gov operational cockpit; canonical `--rased-*` design tokens (do not introduce new color systems). Semantic color: priority/fragile = amber/red, coordination = cyan/blue, projects = purple, facilities = light neutral, selected = bright cyan glow. Arabic RTL primary; technical index names (URI/UII/UOI) always shown behind Arabic labels (موثوقية الطريق / مستوى أثر المشروع / فرصة التنسيق).

## Current map changes (summary)
Schematic SVG fallback active because no Maps key is set. If a real `VITE_GOOGLE_MAPS_API_KEY` + `VITE_GOOGLE_MAPS_MAP_ID` are added to `frontend/.env.local`, the app automatically switches back to the Google-backed map — SchematicMap is only the no-key path.

## Backend / API contracts that MUST remain protected
- URI (deterministic road-reliability heuristic), UII (single-project impact), UOI (project-pair coordination) formulas and their API response shapes.
- `src/types/api.ts` geo/decision types; the durable cockpit URL/state contracts (`entity=`, `pair=`, `layers=`, filters, `tab=`) and case resolution (`resolveCockpitCase`, `resolveMapSelectionFromUrl`).
- Deep-linking + back/forward navigation + keyboard (Escape closes drawer/modal).
- ~288 backend tests already pass; backend was NOT touched this sprint — do not re-run the full backend suite unless backend code changes.

## Tests run and results
- `npm run typecheck:app` → pass
- `npm run test` → **68/68 pass** (12 files)
- `npm run lint` → pass (only pre-existing `only-export-components` fast-refresh warnings in NavIcons/ProjectFilters/ProductContext — not from this sprint)
- `npm run build` → pass
- `git diff --check` → clean

## Tests still required
- Re-run `npm run test` + `npm run build` after any further UI change.
- If `BeforeYouDigPanel`/`StageOverviewView` change rendering, update their tests (`BeforeYouDigPanel.test.tsx` exists).
- Consider adding a focused `SchematicMap` render/interaction test (currently covered indirectly via `App.test.tsx`).

## Known errors / broken states
- None known. Line-ending warnings (LF→CRLF) on Windows are cosmetic.
- The browser preview pane shows a screenshot compositing artifact at exactly 1920×1080 (black fill); the DOM correctly measures 1920×1080 — this is a tooling artifact, not an app bug.

## Run commands
Backend (FastAPI, from repo root — adjust to project layout):
```bash
cd backend && uvicorn app.main:app --reload --port 8000
```
Frontend:
```bash
cd frontend && npm install && npm run dev
```
- Local dev proxies `/api` and `/health` to `http://localhost:8000`.
- `frontend/.env.local` currently points `VITE_API_BASE_URL` at the deployed backend (`https://rased-backend-lovat.vercel.app`), so the frontend works even without a local backend. Empty it to use the local proxy.

### Prompt 2 extended-demo profile

The baseline remains the default. To run the deterministic extended profile (seed `20260723`), set `RASED_DATA_PROFILE=extended_demo` for the backend and `VITE_RASED_DATA_PROFILE=extended_demo` for the frontend before starting both services. Regenerate the checked-in profile only when its source definition changes:

```powershell
backend\.venv\Scripts\python.exe backend\scripts\generate_extended_demo.py
$env:RASED_DATA_PROFILE='extended_demo'
$env:VITE_RASED_DATA_PROFILE='extended_demo'
```

Extended-demo project, facility, complaint, and added geographic records are model data for proof of concept. TomTom remains the separate live traffic source.

## Recommended 3–5 minute demo (real IDs)
1. **Open the map** (front door). KPI strip: 12 roads, 30 projects, 5 priority roads, 13 strong coordination opportunities. Fragile roads glow amber → "these need review before excavation."
2. **Select road `R003` — طريق أبي بكر الصديق** (حي الصحافة) from the list or map. Drawer shows موثوقية الطريق **55/100 → تحتاج مراجعة**, proposed municipal action, reasoning, and 3 projects on the road (تحسين تقاطعات / إصلاح خط رئيسي / ترقية الإنارة).
3. **Show coordination** — drawer lists UOI project pairs on the road (فرص تنسيق). Emphasize: review opportunity, not automated scheduling.
4. **Open "قبل أن تحفر" (Before You Dig)** — pre-execution assessment: road readiness + projects + facilities (مدرسة/مسجد الصحافة) + coordination + disabled "propose for approval" (honest: read-only assessment, decision stays municipal).
5. **Alt project story:** select project `P010`/`P011` (pair `?pair=P010,P011`, "توسعة الطريق + تمديدات ألياف بصرية") to show a concrete two-project coordination case.

## Decisions Codex must NOT reverse
- Keep the SchematicMap fallback; do not re-expose the dead "config missing" placeholder as the primary map. If a Maps key is added, the Google map returns automatically — keep both paths.
- Do not label any heuristic as "AI/ML/prediction/optimization/live data." Keep the "عرض تخطيطي" / "بيانات نموذجية" honesty labels.
- Do not weaken/delete tests to pass; the 5 `App.test.tsx` edits are legitimate (old assertions referenced a UI state that no longer renders).
- Do not change URI/UII/UOI formulas or the cockpit URL/state contracts.
- Do not auto-collapse the control rail on selection (breaks the entity-list multi-select flow covered by `App.test.tsx`).
