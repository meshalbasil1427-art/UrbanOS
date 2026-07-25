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

---

# P0-C — Judge Closing Step & Runtime Truth Correction

Base commit for this patch: `f82bc95057222c28b98d6a0825ed48a1ce960a34`

## 1. Problems fixed

1. **Judge Mode step 6 now actually shows the resident-communication dialog.**
   Step 6 previously re-selected `road:R013` (the same entity as step 5), so
   `MapEvidenceView`'s `selectedProject` — which only resolves from a
   *project* selection — stayed `null`, and `ResidentCommunicationPanel`
   (`if (!open || !project) return null`) silently rendered nothing. Step 6
   now selects `project:P031`, whose road is R013, so the dialog receives
   real project, road, project-decision, and impact-zone data — all from the
   live API, nothing new hard-coded.
2. **Judge panels are now exclusive and deterministic.** A single effect in
   `MapEvidenceView`, keyed on the judge step token, explicitly sets both
   `beforeYouDigOpen` and `residentCommunicationOpen` on every step change:
   closed for steps 1–4, only the assessment panel for step 5, only the
   resident-communication panel for step 6. Stepping back (`السابق`) or
   jumping to any step reruns the same deterministic assignment, so no stale
   panel can ever survive a transition.
3. **Coverage/profile claims are runtime-only.** `isExtendedDemoProfile`
   (built from `VITE_RASED_DATA_PROFILE`) has been removed from every
   display path. `rasedCoverageLabelAr` and the "نطاق تجريبي موسع" badge in
   `MapEvidenceView` now take the backend's `modelContext.data_profile` as an
   explicit parameter/prop, threaded App → MapEvidenceView → MapView →
   TomTomMap. `VITE_RASED_DATA_PROFILE` remains only the frontend's build
   *expectation*, used solely for the mismatch comparison.
4. **Reload retries the model context too.** `fetchModelContext` was
   previously a separate, one-shot `useEffect` disconnected from `load()`.
   It is now one of the ten requests inside the same `load()` cycle, so the
   "إعادة الاتصال" retry button retries it exactly like every other layer,
   with no separate initial request racing it.
5. **Judge Mode always starts from a normalized state.** A single effect
   (merged with the preflight gate, to avoid the two-effects race described
   below) resets selection to neutral, filters to `{}`, layers to `null`,
   the evidence tab to `summary`, the step counter to 0, and navigates to
   `view=overview` — for both the toggle button and a direct `?mode=judge`
   URL / Back-Forward entry.

## 2. A real bug found and fixed during this batch (not in the request)

The preflight-gate effect and the state-normalization effect were originally
two separate `useEffect`s both reacting to `judgeMode`. On the same render
pass they raced: the gate effect stripped `mode=judge` from the URL (on
failure) or left it in place (on success), and the normalization effect then
unconditionally re-added `presentationMode: 'judge'` regardless of the
preflight result — re-opening judge mode right after it had just been
blocked. They are now one effect with one decision. A second, related bug
was caught by the same fix: the merged effect initially evaluated
`judgePreflight.ok` on the very first render, before the initial data fetch
resolves (`apiConnected` is `false` while `mapData.loading` is `true`),
permanently blocking any direct `?mode=judge` deep link even under a valid
`extended_demo` runtime. The effect now waits for `mapData.loading` to
settle before deciding.

## 3. Files changed (this batch)

- `frontend/src/App.tsx` — merged preflight+normalization effect (with the
  loading-race fix), step 6 now selects `project:P031`, `runtimeDataProfile`
  threaded to `MapEvidenceView`.
- `frontend/src/components/views/MapEvidenceView.tsx` — deterministic
  exclusive judge-panel effect; badge now keyed on `runtimeDataProfile` prop
  instead of the removed `isExtendedDemoProfile`; `runtimeDataProfile`
  threaded to `MapView`.
- `frontend/src/components/map/MapView.tsx`, `TomTomMap.tsx` —
  `runtimeDataProfile` prop; `rasedCoverageLabelAr` called with it.
- `frontend/src/lib/dataProfile.ts` — `isExtendedDemoProfile` removed;
  `isExtendedDemoRuntime(runtimeProfile)` and `rasedCoverageLabelAr(runtimeProfile)`
  added as pure functions of the runtime profile.
- `frontend/src/hooks/useMapData.ts` — `fetchModelContext` folded into
  `load()`; the old standalone effect removed.
- Tests updated/added: `App.test.tsx` (step 5/6 dialog assertions, back-nav
  panel-exclusivity assertions, direct `?mode=judge` deep-link test,
  normalized-state-from-URL test), `MapEvidenceView.test.tsx` (badge
  visibility by runtime profile), `dataProfile.test.ts` (runtime-only badge
  truth, incl. an `expectedDataProfile=extended_demo` build scenario via
  `vi.stubEnv` + fresh module import), `useMapData.test.ts` (reload retries
  model-context, no duplicate initial request).

No backend files changed in this batch.

## 4. Test results (this batch)

- Backend: `PYTHONPATH=backend .venv/bin/python -m pytest -q` — **296
  passed**, 0 failed (unchanged from P0; no backend edits in this batch).
- Frontend: `npm run test -- --run` — **114 passed**, 0 failed (104 from P0 +
  10 new: step 5/6 dialog + back-nav assertions folded into the existing
  journey test, one direct-deep-link test, one URL-normalization test, 3
  badge-visibility tests, 2 runtime-truth `dataProfile` tests, 1 reload test).
- `npm run typecheck:app`, `typecheck:node`, `lint` (same six pre-existing
  warnings, zero new), `build`: all pass.

## 5. Browser verification (this batch)

Full six-step journey re-run live against `RASED_DATA_PROFILE=extended_demo`
/ `VITE_RASED_DATA_PROFILE=extended_demo` on freshly-started backend and
Vite dev processes (prior stray processes from an earlier session were the
root cause of a false mismatch-banner reading, since kill-by-PID had left an
orphaned Vite process holding port 5173 with the old baseline build — this
was diagnosed and confirmed via `ps`/port inspection before re-verifying).

New screenshots in `frontend/screenshots/p0-demo-truth/`:
- `judge-step-5-assessment.png` — step 5, "تقييم ما قبل التنفيذ" dialog open, R013 real data (44/100 موثوقية, 70/100 أثر).
- `judge-step-6-resident-communication.png` — step 6, "معاينة إشعار السكان" dialog open at `?entity=project:P031&mode=judge`, showing P031's real impact zone (1484م نطاق ممتد), real affected facility names, and the generated Arabic notice text.

## 6. Regressions / blockers

None found in the final state. Two real bugs were introduced and caught
within this same batch (§2) — never shipped.
