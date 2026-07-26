# P1-RX Acceptance Matrix

Every criterion classified PASS, FAIL, BLOCKED, or NOT APPLICABLE. No
ambiguous statuses. Evidence lives in `P1_RX_IMPLEMENTATION_REPORT.md`,
`P1_RX_DATA_CORRECTION_REPORT.md`, `P1_RX_PERFORMANCE_REPORT.md`,
`P1_RX_RECALCULATED_CASES.md`, and `docs/FINAL_JURY_SPRINT_HANDOFF.md`.

Two HD numbers below (HD-08, HD-10) are inferred from their position in
the sequence rather than independently confirmed against a written HD-08
or HD-10 code comment — every other HD number (01–07, 09) is
grep-verified against an actual in-repo comment citing it. Flagged so
this matrix does not overclaim precision it doesn't have.

## Phase 0 — Chain of custody

| Criterion | Status | Evidence |
|---|---|---|
| Recovery ZIP SHA-256 matched expected value | PASS | Verified during Phase 0 ingestion (prior session) |
| Restored HEAD matches expected `24a1566...` | PASS | `24a156617c4f6296c5f75e772972018f44cb897d` is the exact SHA of `docs(p1): note unsigned-commit limitation from empty signing key` in `git log` |
| Audit ZIP SHA-256 / audit ID matched expected values | PASS | Verified during Phase 0 ingestion (prior session) |
| Working tree clean before Commit A began | PASS | `git status --short` clean at each commit boundary throughout |

## Commit A — Truth regression contracts (HD-01–HD-07, HD-09)

| Criterion | Status | Evidence |
|---|---|---|
| Pure validators for geographic/temporal/provenance truth exist, independent of graph/engine services | PASS | `backend/app/services/municipal_truth_validators.py` |
| Dedicated-fixture backend tests green from the moment they land | PASS | `tests/backend/test_p1_rx_truth_contracts.py`, 25 tests |
| Frontend mirror of the same contracts | PASS | `frontend/src/lib/municipalTruthContracts.ts` + `.test.ts`, 16 tests |

## Commit B — Claim and identity sanitization (HD-03, HD-04, HD-08, HD-09)

| Criterion | Status | Evidence |
|---|---|---|
| Agencies reduced to generic HD-04 labels, no real institution name | PASS | `agencyLabelAr` → `AGENCY_PROTOTYPE_AR`; `AGENCY_BACKEND_AR` dict removed |
| Facilities reduced to generic type-based HD-03 labels | PASS | `facilityNameLabelAr` → `FACILITY_TYPE_GENERIC_LABEL_AR`; `FACILITY_NAME_AR` dict removed |
| No "نافذة تنفيذ" (execution window) claim anywhere in traffic/execution copy | PASS | `preliminaryExecutionUtils.ts` rewritten; `NO_RELIABLE_TIMING_SUGGESTION_AR` replaces the removed windows |
| No "مسار بديل"/"مسارات بديلة" (alternative route) claim | PASS | `buildNearbyNetworkRoads` captioned as context only, never routing |
| No "تعارض"/"كشف تعارض" (conflict) framing for UOI | PASS | `conflictUtils.ts`, `ProjectConflictsView.tsx`, `mapCopy.ts::COORDINATION_REASON_SHORT_AR` rewritten to "فرصة تنسيق" |
| Candidate-pair count vs. high-priority count explicitly distinguished | PASS | `ProjectConflictsView.tsx` — live count + threshold-rule framing, never a hardcoded historical total |
| No live-data claim for model traffic rows | PASS | `FORBIDDEN_LIVE_DATA_PHRASES` guard; `MapEvidenceView.tsx` TomTom badge wording fix |

## Commit C — Geography, status, age, analytical zones (HD-01, HD-02, HD-05, HD-06)

| Criterion | Status | Evidence |
|---|---|---|
| Every road's real-name claim backed by confirmed district geometry | PASS | `P1_RX_DATA_CORRECTION_REPORT.md` §1; `test_p1_rx_data_truth_lock.py` |
| No two unresolved roads share a district sentinel | PASS | Distinct `Unresolved Analytical Segment — Rxxx` per road; `is_unresolved_district` |
| Synthetic district rectangles relabeled, never masquerading as official | PASS | "Prototype Analysis Zone 01–04"; real OSM polygons unchanged |
| Every project status matches the reference-date temporal contract | PASS | 21 corrections (13 shared + 8 extended-only); `test_p1_rx_data_truth_lock.py::test_every_project_status_matches_its_planned_window_in_both_profiles` |
| Every road's surface age matches last_maintenance | PASS | 20 roads recomputed; `test_p1_rx_data_truth_lock.py::test_every_road_surface_age_matches_its_last_maintenance_in_both_profiles` |
| No score preserved by manipulating the engine | PASS | `P1_RX_DATA_CORRECTION_REPORT.md` §5 — every score shift reported, no formula/weight/threshold touched |
| No large unreviewable commit | PASS | Commit C is one isolated, documented data + validator commit; see `P1_RX_IMPLEMENTATION_REPORT.md` for its diff size |

## Commit D — Dates, units, counts, evidence context (HD-06, HD-09)

| Criterion | Status | Evidence |
|---|---|---|
| No raw ISO date in a user-facing surface | PASS | `formatProjectDateRange`, `RoadTimeline`/`roadTimelineUtils.ts` |
| Road age uses correct Arabic number agreement | PASS | `format_road_age_ar` / `surfaceAgeRegisteredLabelAr`; no "N سنة" pattern for N≥3 |
| Future-planned timeline events labeled, not presented as already-occurred | PASS | `isFuturePlanned` field + orange badge on `RoadTimeline` |
| Hidden layer counts shown honestly, not zeroed | PASS | `LayerToggle.tsx` — count + "— مخفاة" suffix |
| Every number has a stated unit | PASS | `P1_RX_FINAL_CLAIM_REGISTER.csv` |

## Commit E — Municipal Arabic and metric semantics (HD-08)

| Criterion | Status | Evidence |
|---|---|---|
| UOI polarity language matches "higher = stronger opportunity," not danger | PASS | `UOI_BAND_AR.Critical` corrected `'حرج'` → `'مرتفعة جدًا'` |
| URI band thresholds match documented boundaries exactly | PASS | `roadReliabilityStatusAr` thresholds `<=39/<=59/<=74/<=89` |
| Project impact "Severe" band wording corrected | PASS | `projectImpactStatusAr` |
| Coordination reasoning copy free of scheduling-authority claims | PASS | `COORDINATION_REASON_SHORT_AR` — "نافذة تنفيذ مشتركة" removed |

## Commit P — Decision overview performance

| Criterion | Status | Evidence |
|---|---|---|
| Cold `/api/decision/overview` under 20s (was >120s) | PASS | Measured 4.02s; `P1_RX_PERFORMANCE_REPORT.md` |
| Warm request under 1s and a genuine cache hit | PASS | Measured 0.0034s |
| Cold and warm responses byte-identical | PASS | `test_decision_overview_cold_and_warm_outputs_are_identical` |
| Full dataset coverage preserved (no silent filtering for speed) | PASS | `test_decision_overview_covers_full_extended_demo_dataset` |
| Operation-count regression guard in place | PASS | `test_decision_overview_computes_uri_and_uii_at_most_once_per_entity` |

## Mandatory recalculation checkpoint

| Criterion | Status | Evidence |
|---|---|---|
| Full recalculation report produced before any Judge Mode change | PASS | `P1_RX_RECALCULATED_CASES.md` / `.csv` |
| Top-3 candidates presented per story (road/project/coordination) | PASS | Same document |
| Execution paused for explicit human approval before Commit F | PASS | `AskUserQuestion` call; user selected "Approve recommended (R001 / P002 / P001+P002)" |
| Prototype corridor (R013/P031) not silently kept as the primary narrative | PASS | Approved answer explicitly drops it; documented as the runner-up in the recalculation report |

## Commit F — Jury journey reconstruction (HD-07)

| Criterion | Status | Evidence |
|---|---|---|
| Six-step journey rebuilt around the approved R001/P001+P002/P002 cases | PASS | `judgeJourney.ts`, `App.tsx` |
| No old anchor (R003/P007/P008/P031/R013) reachable through the journey | PASS | Repo-wide grep confirms zero remaining references outside historical/generic-example contexts; Playwright smoke test of the live six-step journey confirms no old-anchor text renders |
| `StageOverviewView` documented-case cards resolve from live data, not hardcoded English placeholders | PASS | `roadNameLabelAr`/`projectTypeLabelAr` used instead of literal strings |
| Full journey verified live against a running backend | PASS | Playwright smoke test, all six steps, both viewports of interest confirmed |

## Commit G — Integrity lock / blocking tests

| Criterion | Status | Evidence |
|---|---|---|
| Commit A's dedicated-fixture contracts also run against live data | PASS | `tests/backend/test_p1_rx_data_truth_lock.py`, 4 tests, mutation-tested by hand |
| Forbidden phrases scanned against real frontend source, not just synthetic strings | PASS | `frontend/src/lib/forbiddenPhraseSourceScan.test.ts`, 10 tests, mutation-tested by hand |
| Existing decision-explanation forbidden-term guard remains in force | PASS | `FORBIDDEN_DECISION_EXPLANATION_TERMS` in `decision_support_service.py`, pre-existing and unmodified |

## Cross-cutting / global constraints

| Criterion | Status | Evidence |
|---|---|---|
| No Vercel/Production modification | PASS | No deployment action taken |
| No merge, no rebase, no amend, no force-push, no `git clean` | PASS | 9 independent, sequential commits (`b9f72e7`…`c3ea892`), each a new commit |
| No push without explicit instruction | PASS | Not pushed in this session |
| No URI/UII/UOI formula/weight/threshold change | PASS | `P1_RX_DATA_CORRECTION_REPORT.md` §6 |
| No large unreviewable commit | PASS | Each commit scoped to one category (contracts / sanitization / geography+temporal / dates+units / semantics / performance / journey / integrity lock) |
| No existing screenshot deleted | PASS | No screenshot file touched or removed this session |
| No secret exposed, no signing key fabricated | PASS | None accessed or fabricated |
| No P2 work begun | PASS | Not started |
| No mobile-viewport work | PASS | Not attempted |
| Backend test count did not regress (net of documented additions) | PASS | 296 → 330 (+34, all documented: +25 Commit A, +5 Commit P, +4 Commit G; net of other suites' updated-not-added assertions) |
| Frontend test count did not regress (net of documented additions) | PASS | 126 → 153 (+27: +16 Commit A, +10 Commit G, +1 net from Commit F's split/added tests) |
| Typecheck / lint / build clean at every commit boundary | PASS | Re-verified after every commit in this session |

## Final evidence pass (this update)

| Criterion | Status | Evidence |
|---|---|---|
| Full four-viewport acceptance sweep (1920×1080/1440×900/1366×768/1280×720) | PASS | `evidence_viewports.mjs` run; no horizontal overflow (`scrollWidth<=clientWidth`) at overview or Judge Mode road-case state at any of the four sizes; `viewport-*.png` captures in `frontend/screenshots/p1-rx-final/` |
| All 12 required named screenshots present, correctly named, and evidence-integrity clean | PASS | `frontend/screenshots/p1-rx-final/` — 12 files, `SHA256SUMS.txt`; all 12 hashes distinct (no duplicate masquerading as a different state, unlike the audit-flagged 10/11/12 triplet) |
| **Genuine failure→retry→recovery sequence** (backend stopped safely, truthful error captured, backend restarted, actual "إعادة المحاولة" control clicked, real content confirmed loaded, recovery captured) | **PASS** | Backend process killed (`SIGTERM`) and confirmed down (`curl` connection refused) before `09-backend-error.png`; error card + "غير متصلة" badge + retry button all genuinely present; backend restarted and confirmed serving 200 before the retry click; `10-retry-recovered.png` shows the real R001 road file (URI 49/100, "متصلة" badge, no error) reloaded via the actual retry control, not a page refresh |
| Search / layer controls / filters functional | PASS | Live interaction: typed a query and confirmed a matching result rendered; toggled a layer button and confirmed its label changed to include "— مخفاة"; confirmed 5 filter `<select>` elements present |
| All six Judge Mode steps, before-you-dig, recommendation explanation, resident preview | PASS | Live six-step walkthrough; nested `<details>` disclosure correctly opened (outer "عرض الأدلة التفصيلية ومنهجية التوصية" then inner "لماذا ظهرت هذه التوصية؟") to capture a genuinely expanded, non-duplicate explanation screenshot |
| Demo Reset / direct Judge Mode deep link / Back / Forward / Refresh | PASS | Each exercised live and asserted against the resulting URL/DOM state |
| TomTom state captured honestly | PASS | No credential available (`VITE_TOMTOM_API_KEY` empty); badge reads "وضع احتياطي — خريطة تخطيطية" in both captures; asserted programmatically that the badge text never contains "بيانات حية" |
| Live TomTom HTTP 200 / "بيانات حية" smoke test | **BLOCKED (unchanged)** | No `VITE_TOMTOM_API_KEY` available in this environment — recorded honestly as pending, not treated as a delivery-blocking failure per this round's instructions |
| Final recovery ZIP creation and independent verification | See `P1_RX_IMPLEMENTATION_REPORT.md` | Completed in this same update — path/size/SHA-256 recorded there |

## Not applicable in this batch

| Item | Status | Reason |
|---|---|---|
| Mobile viewport testing | NOT APPLICABLE | Out of scope per the master prompt |
| P2 work of any kind | NOT APPLICABLE | Out of scope; not begun |
