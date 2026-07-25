# P1 Acceptance Matrix

Every criterion is classified PASS, FAIL, BLOCKED, or NOT APPLICABLE. No
ambiguous statuses. Evidence for each row lives in
`P1_IMPLEMENTATION_REPORT.md` and `docs/FINAL_JURY_SPRINT_HANDOFF.md`.

## Phase 0 — Baseline

| Criterion | Status | Evidence |
|---|---|---|
| Starting SHA matches `aa80b8f91e1e537ae9527d87fef61d597912dcd2` | PASS | `git rev-parse HEAD` before any change |
| Working tree clean before starting | PASS | `git status --short --branch` |
| Backend: 296 passed | PASS | `pytest -q` from `backend/` |
| Frontend: 114 passed | PASS | `npm run test` |
| Typechecks (app + node) pass | PASS | `npm run typecheck:app` / `typecheck:node` |
| Lint: zero errors, 6 known warnings only | PASS | `npm run lint` |
| Build passes | PASS | `npm run build` |

## Phase 1 — P0-D TomTom Traffic Hotfix

| Criterion | Status | Evidence |
|---|---|---|
| Generated traffic-flow URL contains `style=light` | PASS | `tomTomConfig.test.ts` |
| Generated traffic-flow URL does not contain `style=relative` | PASS | `tomTomConfig.test.ts` |
| URL contains `apiVersion=2` | PASS | `tomTomConfig.test.ts` |
| URL contains `tileSize=256` | PASS | `tomTomConfig.test.ts` |
| URL targets the existing Orbis traffic-flow raster endpoint | PASS | `tomTomConfig.test.ts` |
| Base-map style, endpoint, controls, degradation preserved | PASS | Diff limited to the one style value; `tomTomBaseTileUrl`/`tomTomIncidentTileUrl` unit-tested unchanged |
| Traffic-layer failure preserves base map | PASS | Code inspection: base `TileLayer` render is unconditional on `trafficError`; `TomTomLayerControls.test.tsx` |
| Traffic-layer failure shows truthful warning, no false live-load claim | PASS | `TomTomLayerControls.test.tsx` |
| Full frontend suite passes | PASS | 123/123 after this phase |
| Typechecks / lint / build green | PASS | See report |
| No unrelated file modified | PASS | `git diff --stat` — 3 files, all TomTom-related |
| HTTP 200 runtime verification against live TomTom API | BLOCKED | No `VITE_TOMTOM_API_KEY` available in this sandbox; explicitly deferred to local smoke testing |

## Phase 2 — P1 Jury Journey and Decision Clarity

| Criterion | Status | Evidence |
|---|---|---|
| Browser audit performed before redesign | PASS | Live Playwright/Chromium walkthrough against running `extended_demo` backend, before any UI edit |
| Full six-step journey works | PASS | `App.test.tsx` full-journey test; live browser capture of all 6 steps |
| Direct `?mode=judge` deep link works reliably | PASS | Race-condition fix + dedicated regression test (fails pre-fix, passes post-fix) |
| No dead or silent action | PASS | Every guide/nav control verified live and in tests |
| Current step immediately understandable within ~10s | PASS | Step title is the single visually dominant element in the redesigned guide |
| Recommendation, reason, next action readable within ~10s | PASS | Strengthened "لماذا ظهرت هذه التوصية؟" copy connects each score to meaning/action |
| One dominant primary action per step | PASS | "التالي" is the only filled/high-contrast control; "السابق"/"إنهاء الجولة" are visually secondary |
| Judge controls do not materially obscure evidence | PASS | Sidebar fully visible on steps 1–4 after redesign (was fully covered before); steps 5–6 grazed only at the very bottom edge (was covering the middle section before) |
| Recommendation explanations use runtime values | PASS | `BeforeYouDigPanel.test.tsx` new tests assert the live URI/UII/UOI/count values drive the copy |
| No hardcoded score or invented confidence figure in explanatory copy | PASS | Test explicitly asserts absence of a confidence-percentage pattern; all figures are live variables |
| Municipal responsibility path shows correct next-action per flag | PASS | Pre-existing `decisionLabels.ts` mapping confirmed correct; no change needed |
| No automatic assignment/approval/scheduling/notification implied | PASS | Unchanged existing copy; verified by inspection |
| Step 5 shows only pre-execution assessment | PASS | `App.test.tsx` full-journey test asserts resident dialog absent at step 5 |
| Step 6 shows only resident communication preview | PASS | Same test asserts assessment dialog absent at step 6 |
| Returning backward preserves deterministic panel behavior | PASS | Same test walks backward through steps 6→4 |
| Demo Reset returns to `/cockpit?view=overview`, clears state | PASS | `App.test.tsx`; live capture `08-demo-reset.png` |
| Back / Forward remain correct | PASS | Live Playwright navigation check; existing test suite |
| Full automated tests and build pass | PASS | 126/126 frontend; typecheck/lint/build clean |

## Phase 3 — P1 Desktop Resilience

| Criterion | Status | Evidence |
|---|---|---|
| No horizontal overflow at 1920×1080 | PASS | `document.documentElement.scrollWidth === clientWidth` check |
| No horizontal overflow at 1440×900 | PASS | Same check |
| No horizontal overflow at 1366×768 | PASS | Same check |
| No horizontal overflow at 1280×720 | PASS | Same check |
| No unintended double scrolling | PASS | Visual inspection of all captured viewport screenshots |
| No primary control clipped or hidden | PASS | Guide repositioned to clear both the sidebar and the map legend at 1366/1280px |
| Map remains usable at all four sizes | PASS | Live capture at each size shows a functional, unobstructed map |
| Judge Mode remains readable at all four sizes | PASS | Live capture at each size |
| Loading state never blank | PASS | `LoadingState` component always renders a message; verified live |
| Error state never shows blank screen or stale success messaging | PASS | Live backend-down capture (`09-backend-error.png`) |
| Retry actually refetches model context and data | PASS | Code inspection: all retry call sites use `mapData.reload`, the same function as initial load; live capture (`10-retry-recovered.png`) shows full recovery |
| Failed traffic layer does not remove base map | PASS | Phase 1 evidence (code + test); unchanged by Phase 3 |
| SVG schematic fallback never shows "بيانات حية" | PASS | Live DOM query against the running schematic fallback: 0 occurrences |
| Error messages understandable to a municipal user | PASS | Arabic, per-layer, specific ("موثوقية الطرق: تعذر الاتصال..." etc.), not a generic code/stack trace |
| No broad offline/mock system introduced | PASS | No such system added; verified by diff (`index.css` only) |
| Search / case opening / filters / layer controls functional | PASS | Live interaction check: search filtered results correctly, layer-count toggles visible and functional |
| Road selection / coordination pair / P031 / assessment / resident communication functional | PASS | Exercised throughout the full six-step live journey capture |
| Judge Mode / Demo Reset / Back / Forward / Refresh functional | PASS | Live navigation check (`nav_check.js`) |
| No desktop regression from starting P0 state | PASS | Full frontend + backend suites green throughout; only the guide/CSS/copy files touched |
| Full automated tests and build pass | PASS | 126/126 frontend, 296/296 backend, typecheck/lint/build clean |

## Cross-cutting / global constraints

| Criterion | Status | Evidence |
|---|---|---|
| No Vercel/Production modification | PASS | No deployment action taken |
| No deploy or promote | PASS | Same |
| No merge, no force push | PASS | Three independent commits on the working branch only |
| No URI/UII/UOI formula/weight/threshold/dataset change | PASS | Diff confined to frontend UI/copy/CSS/tests; no backend or data file touched |
| No new map provider | PASS | Same TomTom Orbis provider throughout |
| No chatbot/GenAI/auth/permissions/DB/SMS/external integration added | PASS | None added |
| No mobile-specific redesign | PASS | Desktop-only viewports tested; 390×844/375×812 explicitly excluded |
| Protected Arabic strings unparaphrased | PASS | All seven protected strings ("لماذا ظهرت هذه التوصية؟", "معاينة إشعار السكان", "تقييم ما قبل التنفيذ", "TomTom متصل — بيانات حية", "وضع احتياطي — خريطة تخطيطية", "تعذر الاتصال بـTomTom — تم تشغيل الوضع الاحتياطي", "جاري تحميل خريطة TomTom") verified present verbatim, unchanged |
| Arabic RTL preserved | PASS | `dir="rtl"` on root shell unchanged; all new copy is Arabic |
| Backend/pytest results not worse than baseline | PASS | 296/296, identical to Phase 0 |
| Frontend test count not worse than baseline (net of documented additions) | PASS | 114 → 126 (12 new, all documented above); 0 removed |
| Recovery evidence (this handoff) verifiable | PASS | `docs/FINAL_JURY_SPRINT_HANDOFF.md`, `P1_IMPLEMENTATION_REPORT.md`, screenshots, git log |

## Explicitly deferred (BLOCKED, not FAIL)

| Item | Status | Reason |
|---|---|---|
| Live TomTom HTTP 200 smoke test | BLOCKED | No API credential in this sandbox |
| Live TomTom "بيانات حية" visual confirmation | BLOCKED | Same |

## Not applicable in this batch

| Item | Status | Reason |
|---|---|---|
| Mobile viewport testing (390×844, 375×812) | NOT APPLICABLE | Explicitly out of scope for this batch |
| P2 work of any kind | NOT APPLICABLE | Explicitly out of scope; not begun |
