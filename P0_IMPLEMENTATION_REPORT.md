# P0 — Demo Truth & Judge Journey Integrity — Implementation Report

Base commit: `733974bdf851aa92943836b1bfd120d3da6ee9e8`
Branch: `claude/verify-starting-point-31jk9t`

## 1. Summary of what was fixed

1. **Runtime model context is now a real truth source.** `GET
   /api/meta/model-context` returns `data_profile` (the actual
   `RASED_DATA_PROFILE` the process is running) and `dataset_counts` (roads,
   projects, facilities, districts) computed live from the repositories
   currently loaded — never hard-coded, never guessed from a build-time
   environment variable.
2. **Frontend profile truth guard.** `VITE_RASED_DATA_PROFILE` is now
   documented and treated as only the frontend build's *expectation*. The
   backend's `data_profile` is the actual truth. On a mismatch, a persistent
   Arabic banner explains the conflict and judge mode is blocked from
   starting — no silent no-op, no undocumented state shown as if verified.
3. **Stage Overview "حالات موثقة داخل النموذج" is availability-driven.**
   Under `baseline`, P031 and R013 no longer render as disabled cards — they
   simply do not appear. Under `extended_demo`, all four cases (R003,
   P007+P008, P031, R013) render and open correctly.
4. **Judge Mode is a single typed configuration** (`src/lib/judgeJourney.ts`)
   instead of ad hoc, per-view button handlers. It has six ordered steps
   (overview → R003 → P007+P008 → P031 → pre-execution assessment → resident
   communication preview), السابق/التالي navigation, a "الخطوة X من Y"
   counter, and a single reset action. A preflight check — backend
   connectivity, a known and matching data profile, and every step's
   demo-truth case actually resolving — gates every path into judge mode
   (the toggle button *and* a direct `?mode=judge` deep link), so a failed
   precondition is explained in Arabic and the tour never opens partially.
5. **Demo Reset is complete.** It now returns to `/cockpit?view=overview`
   and clears selection, pair, filters, layers, evidence tab, judge step, and
   the session-scoped TomTom layer preference that judge-mode steps turn on
   (previously left in `sessionStorage` across a reset).
6. **TomTom provider state is typed and truthful.** A new
   `MapProviderStatus` (`loading` / `tomtom-live` / `schematic-config` /
   `schematic-error`) drives the on-screen Arabic status text.
   `tomtom-live` is only reached after a live tile actually loads
   (`tileload` event) — never from API-key presence alone — so "بيانات حية"
   cannot be shown during a schematic fallback.
7. **A real bug found and fixed by this work, not present in the request:**
   the initial judge-mode auto-open effect depended on callbacks whose
   identity changed on every call, creating a render loop that pegged the
   CPU and hung the browser. Fixed by keying the effect on a step token
   instead of the callback identities, and by making the underlying
   `tomTomLayers` update idempotent.

## 2. Files changed

Backend:
- `backend/app/api/meta.py` — model-context endpoint now returns profile + live counts.
- `backend/app/schemas/meta.py` — `DatasetCounts`, extended `ModelContextResponse`.
- `backend/app/services/geo_service.py` — `get_dataset_counts()`.
- `tests/backend/test_model_reference_date.py` — updated payload assertion.
- `tests/backend/test_meta_model_context_profiles.py` — new (profile/counts truth, extended-only 404s under baseline, full demo-truth score assertions).

Frontend:
- `frontend/src/types/api.ts` — `ModelContextResponse` extended.
- `frontend/src/lib/dataProfile.ts` — runtime-vs-expected profile mismatch messaging.
- `frontend/src/lib/judgeJourney.ts` — new: typed steps + preflight.
- `frontend/src/lib/mapProviderStatus.ts` — new: typed TomTom status + Arabic labels.
- `frontend/src/lib/tomTomLayerStorage.ts` — new: shared session-storage helpers (incl. Demo Reset clear).
- `frontend/src/hooks/useMapData.ts` — exposes full `modelContext` + its error.
- `frontend/src/components/panels/JudgeJourneyGuide.tsx` — new: the journey overlay UI.
- `frontend/src/components/views/StageOverviewView.tsx` — documented cases filtered by real availability.
- `frontend/src/components/views/MapEvidenceView.tsx` — old inline judge aside removed; auto-open wiring for judge steps; fixed the render-loop bug.
- `frontend/src/components/map/MapView.tsx` — typed provider status wiring.
- `frontend/src/components/map/TomTomMap.tsx` — `onProviderReady` on first live tile load.
- `frontend/src/App.tsx` — profile-mismatch banner, judge preflight state/effects, journey step navigation, Demo Reset rewrite.
- `frontend/src/index.css` — banner/guide styling (fixed-position overlay; no layout redesign).
- `frontend/src/test/fetchMock.ts` — default model-context mock updated to the new shape.
- New/updated tests (see §4).

Docs:
- `DEMO_RUNBOOK.md`, `HACKATHON_HANDOFF.md` — updated for the new judge-mode behavior and re-verified numbers.
- `P0_IMPLEMENTATION_REPORT.md`, `DEMO_TRUTH_MATRIX.md`, `DEPLOYMENT_ENV_PLAN.md` — new.

No engine/weights/thresholds files under `app/services/{uri,uii,uoi}_calculation_service.py` were touched.

## 3. Values verified straight from the running backend

Queried directly against a live `uvicorn` process for each profile — not assumed from the task prompt:

| Case | Profile | Metric | Value | Matches expected? |
|---|---|---|---|---|
| R003 | baseline & extended_demo | URI | 53 | Yes |
| P007 | baseline & extended_demo | UII | 44 | Yes |
| P008 | baseline & extended_demo | UII | 42 | Yes |
| P007+P008 | baseline & extended_demo | UOI | 75 | Yes |
| P031 | extended_demo only (404 under baseline) | UII | 70 | Yes |
| R013 | extended_demo only (404 under baseline) | URI | 44 | Yes |
| P031+P039 | extended_demo only | UOI | 85 | Yes |

`GET /api/meta/model-context`:
- baseline: `data_profile=baseline`, `dataset_counts={roads:12, projects:30, facilities:20, districts:8}`
- extended_demo: `data_profile=extended_demo`, `dataset_counts={roads:20, projects:55, facilities:36, districts:12}`

No stale hard-coded values (e.g. "R003 = 55", "UII = 43") were found anywhere in the frontend source or docs; the display code already read scores from the API. See `DEMO_TRUTH_MATRIX.md` for the full reconciliation.

## 4. Test results

Backend — `PYTHONPATH=backend .venv/bin/python -m pytest -q` (full suite, `baseline` process): **296 passed**, 0 failed (292 pre-existing + 4 new). `extended_demo` is exercised inside the same run via subprocess isolation (`RASED_DATA_PROFILE=extended_demo` in a child process), since `Settings` is a module-level singleton — this is the existing pattern used by `tests/backend/test_extended_demo_profile.py`, followed by the new `tests/backend/test_meta_model_context_profiles.py`.

Frontend — `npm run test -- --run`: **104 passed**, 0 failed (87 pre-existing + 17 new: `judgeJourney.test.ts`, `dataProfile.test.ts`, `mapProviderStatus.test.ts`, `StageOverviewView.test.tsx` additions, `App.test.tsx` additions covering judge preflight failure + reasons, the full six-step journey, the `?mode=judge` deep-link gate, and Demo Reset).

`npm run typecheck:app`, `npm run typecheck:node`, `npm run lint` (same six pre-existing Fast Refresh warnings, zero new), `npm run build`: all pass.

Baseline (pre-change) was also fully green — 292 backend / 87 frontend / clean typecheck+lint+build — confirmed before any edit, so every number above is a net-new result of this change, not a pre-existing failure being masked.

## 5. Browser verification

See §10 in the task and the Browser Verification section of `HACKATHON_HANDOFF.md`. Screenshots in `frontend/screenshots/p0-demo-truth/`:

- `overview-baseline.png`, `overview-extended.png`
- `judge-preflight-failure.png`
- `judge-journey-r003.png`, `judge-journey-coordination.png`, `judge-journey-p031.png`
- `demo-reset-overview.png`
- `schematic-fallback.png`
- `direct-p031-baseline.png`, `direct-p031-extended.png` (bonus — deep-link truth under both profiles)

`tomtom-live.png` could **not** be captured: this sandbox has no TomTom API credential, so a genuine live connection cannot be established. The `tomtom-live` status and its Arabic label are covered by `mapProviderStatus.test.ts` instead, and the code path requires an actual `tileload` event (not key presence) to reach that state.

## 6. Regressions / blockers

None found. One real bug was discovered and fixed during implementation (the judge-mode auto-open render loop, §1.7) — it never shipped, since it was introduced and caught within this same change.

## 7. Deployment

No Vercel or production configuration was touched. See `DEPLOYMENT_ENV_PLAN.md` for the plan (not applied).
