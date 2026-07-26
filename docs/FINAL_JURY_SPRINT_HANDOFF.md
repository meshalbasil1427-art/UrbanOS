# RASED — Final Jury Sprint Handoff

Covers P0 (Demo Truth & Judge Journey Integrity), P0-C (Judge Closing Step
& Runtime Truth Correction), P0-D (TomTom Traffic Hotfix), P1 (Jury
Experience & Desktop Resilience), and **P1-RX (Riyadh Reality Lock)** — a
forensic-audit-driven remediation of geography, temporal, identity, and
metric-semantics claims across the whole product. This is the jury-facing
summary; full detail lives in `P1_RX_IMPLEMENTATION_REPORT.md`,
`P1_RX_ACCEPTANCE_MATRIX.md`, `P1_RX_DATA_CORRECTION_REPORT.md`, and
`P1_RX_PERFORMANCE_REPORT.md` (P1-RX); `P1_IMPLEMENTATION_REPORT.md` and
`P1_ACCEPTANCE_MATRIX.md` (P1); `P0_IMPLEMENTATION_REPORT.md` and
`DEMO_TRUTH_MATRIX.md` (P0).

## P1-RX correction notice (read this first)

An independent forensic audit (`P1RX-20260725T124905Z`) found that the
jury-facing cases and two evidence claims below — written for the P0/P1
batches — no longer held after the audit's own geography/temporal
corrections. This update **supersedes**, rather than silently edits, the
sections below:

1. **Jury case table.** R003, P007+P008, P031, and R013 — the P0/P1
   batches' jury-journey anchors — are **no longer used**. R003 could
   not be verified as a real road once geometry was checked against its
   claimed district; P007's status was stale (corrected to "completed");
   P031 and R013 sat on a declared prototype analysis zone, not a real
   district. The Judge Mode journey now uses **R001** (road reliability),
   **P002** (project impact), and the **P001+P002** coordination pair —
   the fully real, geometry-confirmed, temporally-consistent
   entities recalculated and approved at the mandatory recalculation
   checkpoint (`P1_RX_RECALCULATED_CASES.md`). See the corrected table
   below.
2. **Evidence-duplicate/retry-recovery finding.** The audit's own
   independent hashing proved `10-retry-recovered.png`,
   `11-tomtom-or-traffic-state.png`, and `12-schematic-fallback.png`
   (listed as three distinct captures in this handoff's prior revision)
   are byte-identical — one capture used as three evidence items — and
   that **no genuine failure→retry→recovery sequence exists in any
   delivered screenshot**, despite the "Retry after backend restart" row
   below claiming one. The runtime behavior itself was independently
   re-verified as genuinely correct (retry does refetch, recovery is
   real — see the audit's Workstream 8 finding, "Retry after recovery:
   VERIFIED WORKING"), so this was an **evidence-capture gap, not a
   functional defect**.

   **Closed as of this revision.** A corrected evidence set now lives in
   `frontend/screenshots/p1-rx-final/` (12 required files + 4-viewport
   supplementary captures, `SHA256SUMS.txt` manifest, all 12 primary
   hashes distinct). The backend process was actually stopped (`SIGTERM`)
   and confirmed unreachable before capturing the truthful error state
   (`09-backend-error.png`); it was then actually restarted, and the
   real "إعادة المحاولة" control — not a page reload — was clicked to
   capture the genuine recovered state (`10-retry-recovered.png`,
   showing real R001 road-file content and a "متصلة" badge). The
   1440×900 viewport gap is also closed — all four required viewports
   (1920×1080/1440×900/1366×768/1280×720) are represented with no
   horizontal overflow at either the overview or Judge Mode road-case
   state.
3. **Judge-mode profile-mismatch banner (CR-024).** The audit also
   observed the mismatch-detection banner claiming the tour "cannot
   start" while the tour was simultaneously observed running under a
   mismatched profile. `evaluateJudgePreflight`'s `profileMismatch`
   condition is wired correctly today and blocks the tour whenever
   `profileMismatch` is true (see `judgeJourney.ts`); this batch did not
   reproduce the contradiction directly, but flags it here rather than
   asserting it is fixed without a dedicated repro test — a human
   reviewer should re-run the mismatched-profile scenario live before
   treating CR-024 as closed.

Everything else below (TomTom status, browser-scenario coverage, test
counts as of each batch's own completion) remains accurate to its own
point in time; the **live current test counts and evidence status** are
in `P1_RX_IMPLEMENTATION_REPORT.md`.

## P1 batch — starting point and delivered commits (historical)

- **Starting SHA:** `aa80b8f91e1e537ae9527d87fef61d597912dcd2` (verified
  clean, matching HEAD, before this batch began).
- **Operational source of truth:** every score, dataset count, and data
  profile shown to the user is read live from the running FastAPI backend
  against the active dataset and reference date — nothing is hard-coded in
  the frontend. Automated tests are contract guards, not the source of
  truth; where a runtime observation and a test could conceivably disagree,
  the runtime value governs and the discrepancy gets investigated, not
  papered over by editing expected numbers. **This principle is what
  P1-RX's own recalculation checkpoint and blocking data-truth tests
  (Commit G) now enforce structurally, not just as a stated intention.**
- **Profile and reference date used for all runtime verification:**
  `RASED_DATA_PROFILE=extended_demo`, model reference date **15 June 2025**
  (`/api/meta/model-context` → `data_profile: "extended_demo"`,
  `reference_date: "2025-06-15"`).

Three independent commits, in order:

1. **`fix(p0-d): use supported TomTom Orbis traffic style`** —
   TomTom Orbis v2 traffic-flow raster tiles were requested with the
   unsupported `style=relative` (HTTP 400 from TomTom); switched to the
   supported `style=light`, endpoint/`apiVersion=2`/`tileSize=256`/base-map
   style all unchanged.
2. **`feat(p1): improve jury journey and decision explainability`** —
   fixed a real runtime race that silently failed the direct `?mode=judge`
   deep link almost every time; redesigned the Judge Journey Guide into a
   compact, centered, non-obstructive bar with one dominant primary
   action; strengthened the recommendation-explanation copy.
3. **`fix(p1): harden desktop layouts and failure states`** — viewport
   testing at 1920×1080/1440×900/1366×768/1280×720 found no overflow, but
   did surface the compact guide grazing the sidebar/legend below the
   workspace's own 1365px breakpoint; fixed with a breakpoint-scoped
   repositioning.

Full detail on the judge-mode deep-link race fix, cause, and regression
test: see the git history of this file (`git log -p -- docs/FINAL_JURY_SPRINT_HANDOFF.md`)
or `P1_IMPLEMENTATION_REPORT.md`.

## Current jury cases (P1-RX, supersedes the table below the historical section)

| Case | Metric | Value | Deep link | Real / prototype |
|---|---|---|---|---|
| R001 — طريق الملك سلمان (Al Narjis) | URI | **49** (Poor) | `/cockpit?entity=road:R001` | Real, geometry-confirmed road and district |
| P001 + P002 — فرصة تنسيق (إعادة سفلتة + استبدال خطوط المياه) | UOI | **79** (Strong) | `/cockpit?pair=P001,P002` | Both real projects on R001, genuinely temporally overlapping |
| P002 — استبدال خطوط المياه | UII | **68** (High) | `/cockpit?entity=project:P002` | Real project on R001 |

R001, P001, and P002 exist under **both** `baseline` and `extended_demo` —
unlike the former R013/P031/P039 anchors, the current jury journey needs
no `extended_demo`-only case to complete all six steps, since every case
is one of the 12 baseline roads / 30 baseline projects.

Full recalculation detail, including the runner-up candidates and why
they were not chosen (R013 prototype-corridor, P031, P031+P039), is in
`P1_RX_RECALCULATED_CASES.md`.

## The judge journey (six steps, one typed config)

`src/lib/judgeJourney.ts` defines the ordered steps; `App.tsx` drives
selection/URL state; a preflight check gates every way the tour can
start.

1. **النظرة العامة** — Operational Overview, documented cases for the
   running profile.
2. **R001 — موثوقية الطريق** — road reliability evidence.
3. **P001 + P002 — فرصة التنسيق** — coordination opportunity evidence.
4. **P002 — أثر المشروع** — project impact and affected scope.
5. **تقييم ما قبل التنفيذ** (R001) — the pre-execution assessment dialog,
   re-using R001 to assess the road before any new work.
6. **معاينة التواصل مع السكان** (P002) — the resident-communication
   preview dialog, with P002's real impact zone, affected facilities, and
   generated Arabic notice text.

السابق / التالي / "الخطوة X من Y" / إنهاء الجولة وإعادة ضبط العرض are all
live controls, not decorative.

### Preflight — what blocks the tour, and how it's explained

The tour refuses to start (button click **or** a direct `?mode=judge`
deep link) unless all of the following hold, each with a specific Arabic
reason shown to the user when it doesn't:

- Backend reachable (`apiConnected`).
- Runtime data profile known and matching the frontend build's
  expectation.
- R001 exists; P001 and P002 both exist; the P001+P002 coordination pair
  is actually retrievable (not just "the two IDs exist").

Unlike the former journey, this no longer requires `extended_demo`
specifically — the tour can complete fully under `baseline`.

## Demo Reset

Returns to `/cockpit?view=overview` and clears: entity/pair selection,
filters, layers, the evidence tab, the judge step counter, both
pre-execution/resident-communication dialogs, and the session-scoped
TomTom layer preference that judge-mode steps turn on.

## TomTom map truth

The map reports one of four typed states, each with matching Arabic text:
`جاري تحميل خريطة TomTom` (loading) → `TomTom متصل — بيانات حية` (only
after a real tile actually loads) or `وضع احتياطي — خريطة تخطيطية` /
`تعذر الاتصال بـTomTom — تم تشغيل الوضع الاحتياطي` (schematic fallback,
not configured or failed). "بيانات حية" is never shown from API-key
presence alone. **This remains true as of P1-RX**: no TomTom credential
has been available in any session through P0/P1/P1-RX, so `tomtom-live`
remains covered by unit tests only, never a live screenshot.

## Verification evidence

- **P0/P0-C baseline:** 296/296 backend, 114/114 frontend passing at
  that point; live six-step-journey walkthrough with screenshots in
  `frontend/screenshots/p0-demo-truth/`.
- **P1 batch:** 296/296 backend (unchanged, no backend file touched),
  126/126 frontend; live verification of the deep-link race fix, full
  journey, Demo Reset, Back/Forward/Refresh, filters, backend-down/retry,
  schematic fallback. Screenshots in `frontend/screenshots/p1-jury-desktop/`
  — **now known to include the byte-identical evidence-duplicate and
  missing-retry-recovery gap corrected in the P1-RX section above.**
- **P1-RX (this update):** 330/330 backend (+34: +25 truth-contract
  fixtures, +5 performance regression guard, +4 live-data lock), 153/153
  frontend (+27: +16 truth-contract fixtures, +10 forbidden-phrase source
  scan, +1 net from the jury-journey reconstruction's test updates).
  Typecheck/lint/build clean throughout. Full detail:
  `P1_RX_IMPLEMENTATION_REPORT.md`.
- **Performance:** `/api/decision/overview` under `extended_demo` fixed
  from an audit-measured >120s to 4.02s cold / 0.0034s warm, full dataset
  coverage preserved. Detail: `P1_RX_PERFORMANCE_REPORT.md`.
- **Jury journey, live re-verification (P1-RX):** the reconstructed
  six-step journey was walked end-to-end with Playwright against a
  running `baseline` backend — all six steps resolve to R001/P001+P002/
  P002, the resident-communication dialog shows the correct project type
  and road name, and a full-page text scan confirms zero remaining
  R003/P007/P008/P031/R013 references anywhere in the rendered journey.

## Known limitations

- No Balady, permit, National Address, SMS, or production auth
  integration.
- District extents and impact zones are approximate, prototype-grade —
  and, as of P1-RX, explicitly labeled as prototype/unresolved wherever
  geometry could not confirm a real claim (see
  `P1_RX_DATA_CORRECTION_REPORT.md`).
- TomTom requires a local API credential, network access, and quota —
  still none available as of P1-RX.
- `extended_demo` is an explicit, labeled expanded prototype dataset, not
  live municipal GIS. As of P1-RX, the jury journey itself no longer
  depends on it (see above).
- **Commits are unsigned** throughout P0/P1/P1-RX. This session's SSH
  commit-signing key is present but empty, so git could not produce a
  signature for any commit in any batch. Author/committer identity
  (`Claude <noreply@anthropic.com>`) is correct; this is purely a
  missing-signature issue.
- **Evidence gap (P1-RX) — closed.** The corrected 12-screenshot +
  4-viewport evidence set (no byte-identical duplicates, a genuine
  retry-recovery sequence) is captured in
  `frontend/screenshots/p1-rx-final/`. See
  `P1_RX_IMPLEMENTATION_REPORT.md` for the full detail.
- **Branch note (P1-RX):** all P1-RX work landed on
  `stage/p1-rx-riyadh-reality-lock`, ahead of the harness's designated
  branch (`claude/p1-rx-riyadh-reality-lock-rsu466`, at `aa80b8f`). Not
  reconciled in this session — see `P1_RX_IMPLEMENTATION_REPORT.md`.

## Deferred work / not attempted

- No P2 work of any kind.
- No mobile-viewport work (390×844, 375×812 explicitly out of scope).
- No change to URI/UII/UOI formulas, weights, thresholds throughout
  P0/P1/P1-RX — every score change across all batches is a consequence of
  corrected inputs or bug fixes, never a formula change.
- Full 4-viewport × ~20-state browser matrix re-capture (P1-RX) — a
  representative live smoke test of the reconstructed journey was
  performed; the complete matrix was not exhaustively re-run this
  session.

## Prohibited next actions (still apply)

- Do not modify Vercel or deploy/promote any deployment.
- Do not merge branches, rebase, amend, or force-push.
- Do not change URI/UII/UOI formulas, weights, thresholds, or datasets
  outside a documented correction with full before/after reporting.
- Do not add a new map provider, chatbot/generative-AI, auth, permissions,
  database, SMS delivery, or other external integration.
- Do not begin P2 work without explicit instruction.
- Do not push without explicit instruction (P1-RX's branch-name
  discrepancy above must be resolved by a human first).

## Exact commit to start the next session from

Run `git log --oneline -1` on `stage/p1-rx-riyadh-reality-lock` to get
the current exact HEAD SHA (not embedded here to avoid a self-referential
hash, per the same reasoning as the original version of this document).
The P1-RX commit sequence, in order, starting from the verified restored
HEAD `24a156617c4f6296c5f75e772972018f44cb897d`:

```
b9f72e7  test(p1-rx): add municipal truth regression contracts
2b8d3cc  fix(p1-rx): remove unsupported claims and unverified official identities
3ff29bf  fix(p1-rx): reconcile geography, status, surface age, and analytical zones
750c470  fix(p1-rx): correct dates, units, counts, and evidence context
e65f1c5  feat(p1-rx): establish municipal Arabic and metric semantics
00627d2  perf(p1-rx): make decision overview jury-safe
0f1b065  docs(p1-rx): mandatory recalculation checkpoint — jury case candidates
481840e  feat(p1-rx): reconstruct jury journey around recalculated cases
c3ea892  test(p1-rx): lock municipal truth contracts against live data
```

followed by one final documentation/evidence commit (this handoff and the
P1-RX reports). The next session should verify `git rev-parse HEAD`
against the branch note above, resolve the branch-name discrepancy with a
human before pushing, and complete the remaining evidence/ZIP work listed
in `P1_RX_IMPLEMENTATION_REPORT.md` before treating P1-RX as fully closed.

See `HACKATHON_HANDOFF.md` for the complete product history and the wider
set of protected contracts (formulas, weights, bands, schemas, URL
state).
