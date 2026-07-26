# P1-RX — Riyadh Reality Lock — Implementation Report

Forensic-audit-driven remediation of the RASED municipal decision-support
prototype. Governing principles: no invented Riyadh geography, no
real-looking entity without provenance, no model data presented as live,
no technical term leaked into the user journey, no number without
meaning/unit/source, no municipal claim beyond system capability, no old
demo score preserved by manipulating the engine, no large unreviewable
commit, no silent change to the jury story.

## Starting point

- **Restored HEAD:** `24a156617c4f6296c5f75e772972018f44cb897d` — verified
  against the recovery ZIP's SHA-256 and expected restored HEAD during
  Phase 0 chain-of-custody validation (prior session).
- **Audit package:** `P1RX-20260725T124905Z` — SHA-256 and audit ID
  verified during Phase 0 ingestion (prior session).
- **Branch:** all work developed on `stage/p1-rx-riyadh-reality-lock`.
  See "Branch note" below — this is a discrepancy from the harness's
  designated branch name that a human should be aware of before any push.

## Commit sequence (this session)

| Commit | SHA | Summary | Files | Diff size |
|---|---|---|---|---|
| A | `b9f72e7` | Municipal truth regression contracts (validators + dedicated-fixture tests, backend and frontend) | 4 | +553 |
| B | `2b8d3cc` | Claim/identity sanitization: generic agency/facility labels, no execution-window/routing/conflict claims | 24 | +252 / −324 |
| C | `3ff29bf` | Geography, project status, road age, analytical-zone corrections (data + validators + data-integrity relaxation) | 22 | +454 / −380 |
| D | `750c470` | Dates, units, counts, evidence context (no raw ISO, correct age wording, honest hidden-layer counts) | 6 | +91 / −19 |
| E | `e65f1c5` | Municipal Arabic and metric-semantics corrections (UOI polarity wording, URI/UII band wording) | 2 | +13 / −11 |
| P | `00627d2` | Decision-overview performance fix (>120s → 4.02s cold, 0.003s warm) | 6 | +316 / −48 |
| Checkpoint | `0f1b065` | Mandatory recalculation checkpoint — jury candidates (docs only) | 2 | +243 |
| F | `481840e` | Jury journey reconstruction around the approved R001/P001+P002/P002 cases | 9 | +172 / −198 |
| G | `c3ea892` | Integrity lock: blocking truth-contract tests against live data + real-source forbidden-phrase scan | 3 | +226 |

**Totals since the restored HEAD:** 64 files changed, 2,318 insertions,
978 deletions across 9 commits (`git diff --stat 24a1566..HEAD`).

## What each commit actually did

**A — Truth regression contracts.** Added
`app/services/municipal_truth_validators.py`: pure, dependency-free
functions for project-status/reference-date consistency, road-age/
maintenance consistency, real-name/district provenance rules, and
forbidden-phrase constants for live-data, scheduling, routing, conflict,
and authority claims. 25 backend tests + 16 frontend tests against
dedicated fixtures, green from the moment they land — deliberately not
yet checked against the (still-uncorrected) live data, since that data
correction hadn't happened yet.

**B — Claim and identity sanitization.** Rewrote agency and facility
labeling to generic HD-03/HD-04 patterns; rewrote the
preliminary-execution/traffic-evidence copy to remove every execution-
window and alternative-route claim; rewrote coordination copy to remove
"تعارض"/"كشف تعارض" (conflict) framing in favor of "فرصة تنسيق"
(coordination opportunity); split the coordination view's candidate-pair
count from its high-priority-case count so neither is a stale hardcoded
number.

**C — Geography, status, age, analytical zones.** The largest data
change: corrected 8 roads' real-name/district claims to generic
placeholders where geometry couldn't confirm them (with per-road
unresolved-district sentinels, never shared), relabeled 4 synthetic
district rectangles as declared prototype zones, corrected 21 project
statuses and 20 roads' surface ages against the fixed reference date, and
redated 8 out-of-window complaints. Full before/after detail in
`P1_RX_DATA_CORRECTION_REPORT.md`. `data_integrity.py`'s district
coverage check was relaxed from an exact set match to a
missing/duplicate-only check, since real districts may now legitimately
go unreferenced.

**D — Dates, units, counts, evidence context.** Project date ranges and
road-age wording now use formatted Arabic dates/correct number agreement
instead of raw ISO strings; future-planned timeline events are labeled as
such rather than presented as already-occurred; hidden map layers show
their real count with a "— مخفاة" (hidden) suffix instead of being
zeroed.

**E — Municipal Arabic and metric semantics.** Fixed the UOI Critical-band
label (was "حرج"/critical-sounding, now "مرتفعة جدًا"/very-high, matching
"higher = stronger opportunity" instead of implying danger); corrected
URI band thresholds to their exact documented boundaries; removed a
remaining "نافذة تنفيذ مشتركة" (shared execution window) phrase from
coordination reasoning copy.

**P — Decision-overview performance.** Root-caused and fixed the O(n²)
coordination loop, redundant per-entity engine recomputation, a missing
`@lru_cache` on the injected service (defeating its own response cache
across requests), and an O(V) graph-mutation safety check re-run tens of
thousands of times per request. Full detail in
`P1_RX_PERFORMANCE_REPORT.md`.

**Mandatory recalculation checkpoint.** Before touching the jury journey
itself, recalculated every candidate score against the corrected data,
produced `P1_RX_RECALCULATED_CASES.md`/`.csv` (top-3 candidates per story:
road reliability, project impact, coordination opportunity), and stopped
for explicit human sign-off via `AskUserQuestion`. The user approved the
fully-recommended, entirely-real/verified set — R001 (road), P002
(project), P001+P002 (coordination) — explicitly dropping the R013/P031
prototype-corridor pair from the primary narrative.

**F — Jury journey reconstruction.** Rebuilt the six-step Judge Mode
journey's step config, preflight gate, and navigation around the
approved R001/P001+P002/P002 cases, replacing every reference to the
former R003/P007+P008/P031/R013 anchors across `judgeJourney.ts`,
`App.tsx`, `StageOverviewView.tsx`, `DeliveryReadinessView.tsx`, and
associated tests. Verified live with a Playwright smoke test of the full
six-step journey against a running baseline backend: all six steps
resolve to the approved entities, and a repo-wide grep plus the live DOM
text confirm zero remaining old-anchor references.

**G — Integrity lock.** Added the blocking second layer Commit A's own
tests promised: `test_p1_rx_data_truth_lock.py` runs the same temporal/
geographic validators against the actual `roads.csv`/`projects.csv`/
`district_geometries.csv` rows in both profiles, and
`forbiddenPhraseSourceScan.test.ts` scans every real frontend source file
for the forbidden-phrase constants. Both suites were mutation-tested by
hand (temporarily reintroducing a stale status, a contradicted road age,
and a forbidden phrase) to confirm they fail before being confirmed green
against the corrected data.

## Test and quality gate progression

| Gate | Start (post-24a1566) | End (post-Commit G) |
|---|---:|---:|
| Backend pytest | 296/296 | **330/330** |
| Frontend vitest | 126/126 | **153/153** |
| Typecheck (app) | clean | clean |
| Lint | 6 pre-existing warnings, 0 errors | 6 pre-existing warnings, 0 errors (unchanged) |
| Production build | clean | clean |

Re-verified at every commit boundary in this session, not only at the
end.

## Branch note (for the human reviewer)

This session's designated branch, `claude/p1-rx-riyadh-reality-lock-rsu466`,
is at `aa80b8f` — 14 commits behind the actual work, which landed on
`stage/p1-rx-riyadh-reality-lock` (linear history, same lineage, no
divergent branch point). Per this batch's own constraints, nothing was
pushed, merged, or rebased to reconcile this. Before any push, a human
should decide how to land these 9 commits (`b9f72e7`…`c3ea892`) onto the
designated branch name.

## Remaining before sign-off (not completed in this session)

1. **Screenshot evidence pass.** The audit found a byte-identical
   duplicate across 3 of the 12 required screenshots
   (`10-retry-recovered.png`/`11-tomtom-or-traffic-state.png`/
   `12-schematic-fallback.png`) and no genuine failure→retry→recovery
   sequence anywhere in the delivered evidence set, plus a missing
   1440×900 viewport. This was not re-captured in this session; the
   corrected evidence set (12 named files + 4 viewport variants, no
   duplicates, a genuine retry sequence) is the next concrete task.
2. **Full browser matrix.** A representative live Playwright smoke test
   of the reconstructed Judge Mode journey was performed as part of
   verifying Commit F (all six steps, real backend, no old-anchor
   leaks) — but the master prompt's full 4-viewport × ~20-state matrix
   was not exhaustively re-run in this session.
3. **TomTom live credential.** Still no `VITE_TOMTOM_API_KEY` available
   in this environment; the fallback state remains the only one
   verified live, consistent with every prior handoff.
4. **`docs/FINAL_JURY_SPRINT_HANDOFF.md`.** Updated in this commit
   sequence to correct the R003/P007+P008/P031/R013 references and the
   evidence-duplicate/retry-recovery inconsistency the audit flagged —
   see that file directly for the corrected narrative.
5. **Final recovery ZIP.** Not created in this session. Creating and
   independently verifying it (ZIP integrity, `SHA256SUMS`, bundle
   verify, patch-apply-and-diff-check in a clean clone) is the last step
   before the mandatory human-review stop.

No P2 work, no deploy, no merge, and no push were performed or attempted
in this session.
