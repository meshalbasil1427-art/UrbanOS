# RASED — Final Jury Sprint Handoff

Covers the P0 (Demo Truth & Judge Journey Integrity) and P0-C (Judge Closing
Step & Runtime Truth Correction) sprints. This is the jury-facing summary;
full implementation detail lives in `P0_IMPLEMENTATION_REPORT.md` and
`DEMO_TRUTH_MATRIX.md`.

## What the jury sees, and why it's true

Every number displayed in the product — road reliability (URI), project
impact (UII), coordination opportunity (UOI), dataset counts, and the active
data profile — is read live from the FastAPI backend at demo time. Nothing
is hard-coded in the frontend, and nothing shown as "documented" or
"available" is a dead end.

| Case | Metric | Value | Deep link |
|---|---|---|---|
| R003 — طريق أبي بكر الصديق | URI | **53** (Poor) | `/cockpit?entity=road:R003` |
| P007 + P008 — فرصة تنسيق | UOI | **75** (Strong) | `/cockpit?pair=P007,P008` |
| P031 — توسعة الطريق (حي العارض) | UII | **70** (Severe) | `/cockpit?entity=project:P031` |
| R013 — المحور الرئيسي بحي العارض | URI | **44** (Poor) | `/cockpit?entity=road:R013` |
| P031 + P039 — أقوى فرصة تنسيق لـP031 | UOI | **85** (Critical) | — |

R003, P007, and P008 exist under both `baseline` and `extended_demo`. P031,
R013, and P039 exist **only** under `extended_demo` — under `baseline` the
backend correctly returns 404 for them, and the frontend correctly does not
render them as cards, disabled or otherwise.

## The judge journey (six steps, one typed config)

`src/lib/judgeJourney.ts` defines the ordered steps; `App.tsx` drives
selection/URL state; a preflight check gates every way the tour can start.

1. **النظرة العامة** — Operational Overview, documented cases for the
   running profile.
2. **R003** — road reliability evidence.
3. **P007 + P008** — coordination opportunity evidence.
4. **P031** — project impact and affected scope.
5. **تقييم ما قبل التنفيذ** (R013) — the pre-execution assessment dialog.
6. **معاينة إشعار السكان** (P031) — the resident-communication preview
   dialog, with P031's real impact zone, affected facilities, and generated
   Arabic notice text.

السابق / التالي / "الخطوة X من Y" / إنهاء الجولة وإعادة ضبط العرض are all
live controls, not decorative. Every step's target case is confirmed to
exist before the tour is allowed to start — there is no clickable step that
silently does nothing.

### Preflight — what blocks the tour, and how it's explained

The tour refuses to start (button click **or** a direct `?mode=judge` deep
link) unless all of the following hold, each with a specific Arabic reason
shown to the user when it doesn't:

- Backend reachable (`apiConnected`).
- Runtime data profile known and matching the frontend build's expectation
  (`data_profile` from `/api/meta/model-context`, compared against
  `VITE_RASED_DATA_PROFILE`).
- R003 exists; P007 and P008 both exist; the P007+P008 coordination pair is
  actually retrievable (not just "the two IDs exist").
- P031 and R013 exist (i.e. `extended_demo` is running).

Under `baseline`, the tour is always refused — correctly, since the tour's
own steps 4–6 require `extended_demo`-only cases.

## Demo Reset

Returns to `/cockpit?view=overview` and clears: entity/pair selection,
filters, layers, the evidence tab, the judge step counter, both
pre-execution/resident-communication dialogs, and the session-scoped TomTom
layer preference that judge-mode steps turn on. Back/Forward through a reset
does not break — covered by `App.test.tsx`.

## TomTom map truth

The map reports one of four typed states, each with matching Arabic text:
`جاري تحميل خريطة TomTom` (loading) → `TomTom متصل — بيانات حية` (only after
a real tile actually loads) or `وضع احتياطي — خريطة تخطيطية` /
`تعذر الاتصال بـTomTom — تم تشغيل الوضع الاحتياطي` (schematic fallback, not
configured or failed). "بيانات حية" is never shown from API-key presence
alone. This sandbox has no TomTom credential, so `tomtom-live` is covered by
unit tests (`mapProviderStatus.test.ts`) rather than a live screenshot; the
fallback states were captured live.

## Verification evidence

- Backend: 296/296 pytest passing, in both `baseline` and `extended_demo`
  (profile-isolated via subprocess, since `Settings` is a module singleton).
- Frontend: 114/114 vitest passing; typecheck (app + node), lint (same six
  pre-existing Fast Refresh warnings, zero new), and production build all
  pass.
- Live-browser walkthrough of the full six-step journey against a real
  `extended_demo` backend, including both new dialogs (step 5, step 6), with
  screenshots in `frontend/screenshots/p0-demo-truth/`.
- Every score above was queried directly from a running backend process,
  not assumed from a spec — see `DEMO_TRUTH_MATRIX.md` for the full
  reconciliation table and how to re-derive it.

## Known limitations (unchanged from the wider hackathon handoff)

- No Balady, permit, National Address, SMS, or production auth integration.
- District extents and impact zones are approximate, prototype-grade.
- TomTom requires a local API credential, network access, and quota.
- `extended_demo` is an explicit, labeled expanded prototype dataset, not
  live municipal GIS.

See `HACKATHON_HANDOFF.md` for the complete product history and the wider
set of protected contracts (formulas, weights, bands, schemas, URL state).
