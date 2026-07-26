# P1-RX — Performance Report (Commit P)

Scope: `GET /api/decision/overview` under `RASED_DATA_PROFILE=extended_demo`
(20 roads, 55 projects, 36 facilities, 12 district entities — 1,485
theoretical unordered project pairs). This is a different endpoint from
the one covered by the repository's existing `PERFORMANCE_REPORT.md`
(`/api/uoi/all`, fixed in an earlier sprint); this report is specific to
the P1-RX audit's own finding against the decision-overview aggregation
path.

## The defect

The forensic audit measured `/api/decision/overview` exceeding two
minutes at the `extended_demo` scale — meaning a jury machine hit this
delay on every cold overview load, not an edge case.

Three compounding root causes, found by profiling the service method
directly (bypassing FastAPI's threadpool wrapper, which otherwise hides
the real cost behind a lock-acquire frame in `cProfile` output):

1. **O(n²) coordination loop.** The overview handler recomputed URI/UII
   from scratch for every one of the ~1,485 candidate pairs' fragility
   and disruption checks, instead of reusing
   `UOICalculationService.calculate_uoi_all`'s own amortized batch
   computation.
2. **Redundant per-entity recomputation.** URI and UII were recalculated
   once per road/project *and again* inside the coordination loop above
   — thousands of duplicate engine calls for 20 roads / 55 projects.
3. **An O(V) graph-mutation safety check, re-run tens of thousands of
   times.** `read_only_graph` (`app/graph/read_safety.py`) called
   `graph.number_of_edges()` on every entry to verify no mutation
   occurred — cheap once, but the overview handler entered it on the
   order of 45,000 times across all its nested calls, each one an O(V)
   walk over the graph.

## The fix

- `DecisionSupportService.get_decision_overview` now precomputes
  `uri_by_road` / `uii_by_project` once, and calls
  `UOICalculationService.calculate_uoi_all` (its own amortized batch
  path) for the coordination view instead of a manual nested loop.
- `get_project_decision_insight` / `get_road_decision_insight` accept
  optional pre-computed `uri_result` / `uii_result` / `road_uri_scores`
  keyword arguments so a caller that already has the value never
  triggers a second computation.
- `get_decision_support_service()` gained `@lru_cache` — it is a FastAPI
  dependency-injected service, and without this decorator a fresh
  instance (and a fresh, empty response cache) was constructed on every
  request, defeating the response-level cache entirely across requests.
- `read_only_graph` gained a `threading.local()`-based reentrancy guard:
  a nested call re-entering the guard on the *same* graph object skips
  the repeated `number_of_edges()` recheck, since the outer guard already
  established the graph will not be mutated during this call tree.

## Before / after (measured in this environment)

| Measurement | Before | After |
|---|---:|---:|
| Cold `/api/decision/overview` (`extended_demo`) | >120 s (audit finding) | **4.02 s–4.77 s across repeated runs** |
| Warm `/api/decision/overview` (same process, second request) | not applicable (cache never hit — see below) | **0.003 s–0.005 s across repeated runs** |
| Intermediate fix (precompute + `calculate_uoi_all`, before the `@lru_cache`/reentrancy-guard fixes) | — | 16 s cold, 7 s warm (cache still missing) |

Reconfirmed at the final evidence pass gate: cold 4.77s / warm 0.0046s /
byte-identical output / full 55 project + 20 road + 37 coordination-pair
coverage — consistent with every earlier measurement in this batch.

The intermediate numbers are included deliberately: fixing only the O(n²)
loop was not sufficient on its own — the service-instance cache bug and
the O(V) guard cost were independent defects that would have shipped a
"fixed" overview still ~4x slower than the final result and with a
warm-request cache that never actually hit.

**Coverage is unchanged**: the fixed endpoint still returns all 55
project insights, 20 road insights, and the full coordination view — no
candidate was dropped to make the timing look better. Confirmed by
`test_decision_overview_covers_full_extended_demo_dataset` and
`test_decision_overview_cold_and_warm_outputs_are_identical` (byte-equal
JSON between the cold and warm response).

## Regression guard

`tests/backend/test_p1_rx_decision_overview_performance.py` (Commit P,
5 tests):

- Cold request completes in under 20s (generous bound for CI/container
  variance; fails hard on any regression back toward the pre-fix
  behavior, and is far above the ~4s measured here).
- Warm request completes in under 1s (asserts the cache is actually
  hit).
- Cold and warm responses are byte-identical (no stale/reduced-coverage
  cache result).
- Full dataset coverage (55 projects, 20 roads).
- **Operation-count regression guard**: with tracked calls to
  `URICalculationService.calculate_uri_for_road` and
  `UIICalculationService.calculate_uii_for_project`, a single overview
  request must call URI at most `road_count + project_count * 4` times
  and UII at most `project_count * 2` times, and both must stay strictly
  below the number of coordination pairs (`pair_count`) — the exact
  signature of the O(n²) defect this fix removes. The bound is looser
  than "exactly once per entity" because `UIICalculationService`'s own
  road-criticality factor calls URI internally, uncached across the two
  separate UII computation contexts (once in the project-insights
  precompute, once inside UOI's own disruption-score cache) — a known,
  accepted scope limitation (see below), not something this test
  pretends is fully eliminated.

## Known remaining limitation (accepted, not fixed in this batch)

UII's internal road-criticality factor recomputes URI rather than
reusing the caller's precomputed value, so URI is called more times than
the strict "once per road" ideal (bounded by `project_count`, not
`pair_count` — no longer O(n²), but not O(1) either). Fixing this fully
would require restructuring `UIICalculationService`'s internal caching
architecture, which was judged out of scope once the timing targets
(cold <20s, warm <1s) were already met with a wide margin — a genuine
architecture change deferred rather than a hidden gap.
