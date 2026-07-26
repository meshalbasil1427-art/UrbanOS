# P1-RX — Data Correction Report

Every dataset row changed by the P1-RX audit remediation, with the
before/after value, the rule that made the after value correct, and the
test that now locks it. Full commit: `3ff29bf` ("fix(p1-rx): reconcile
geography, status, surface age, and analytical zones") plus the complaint
redate in the same commit and the metric-semantics rewrite in `e65f1c5`.

## 1. Road identity and district (HD-01/HD-02)

**Rule:** a road may keep a real Riyadh name and a real district only
where the audit's geometry check confirmed the road actually intersects
its claimed district by a defensible majority share (>=50% of the road's
length). Everywhere that check failed or could not be run, the honest
answer is a labeled placeholder, not an invented but plausible-looking
name.

| Road | Before (name / district) | After (name / district) | Why |
|---|---|---|---|
| R001 | King Salman Road **(North Section)** / Al Narjis | King Salman Road / Al Narjis | Kept — confirmed real; the unverifiable "(North Section)" qualifier was dropped since no source distinguishes a section |
| R002 | Al Thumama Road / Al Malqa | Prototype Analytical Corridor 02 / Unresolved Analytical Segment — R002 | Real road name over unverified/minority-intersection geometry |
| R003 | Abu Bakr Al Siddiq Road / Al Sahafa | Prototype Analytical Corridor 03 / Unresolved Analytical Segment — R003 | Same — this was the prior jury-journey anchor; no deterministic, non-fabricated geometry confirmed it, so it is generalized like every other unverified road, with no exception carved out for its prior prominence |
| R004 | Prince Mohammed bin Salman Road / Al Yasmin | Prototype Analytical Corridor 04 / Unresolved Analytical Segment — R004 | Same |
| R005 | Al Olaya Street — Northern Section / Al Rabie | Prototype Analytical Corridor 05 / Unresolved Analytical Segment — R005 | Same |
| R006 | King Khalid Road / Hittin | King Khalid Road / Hittin | Kept — confirmed real |
| R007 | King Fahd Road / Al Aqiq | King Fahd Road / Al Aqiq | Kept — confirmed real |
| R008 | Imam Saud bin Faisal Road / Al Narjis | Prototype Analytical Corridor 08 / Unresolved Analytical Segment — R008 | Same as R002 |
| R009 | Northern Ring Road Connector / Al Malqa | Prototype Analytical Corridor 09 / Unresolved Analytical Segment — R009 | Same |
| R010 | King Abdulaziz Road / Al Ghadeer | King Abdulaziz Road / Al Ghadeer | Kept — confirmed real |
| R011 | Anas bin Malik Road / Al Sahafa | Prototype Analytical Corridor 11 / Unresolved Analytical Segment — R011 | Same |
| R012 | Prince Turki bin Abdulaziz Al Awwal Road / Al Yasmin | Prototype Analytical Corridor 12 / Unresolved Analytical Segment — R012 | Same |
| R013–R020 (`extended_demo` only) | Fully invented road names on synthetic district rectangles (Al Arid, Qurtubah, Al Wadi, Al Nuzha — one of which overlapped the real Al Narjis polygon by 71%) | Prototype Analytical Corridor 13–20 / Prototype Analysis Zone 01–04 | Synthetic geometry generalized the same way; the four synthetic zone rectangles are explicitly relabeled "Prototype Analysis Zone" rather than kept under real district names they don't actually match |

**Each unresolved road gets its own distinct sentinel** (`Unresolved
Analytical Segment — Rxxx`), never a shared placeholder value — a shared
value would create a false "same district" signal for the UOI engine's
district-match factor between two roads that have nothing in common.

The 8 real OSM-sourced district polygons (`district_geometries.csv`,
`source_type=openstreetmap`) are untouched. `data_integrity.py`'s
district-geometry check was relaxed from an exact 1:1 set match to a
coverage check, since a real district polygon may now legitimately exist
without any road currently claiming it.

**Locked by:** `tests/backend/test_geo_readiness.py`,
`tests/backend/test_spatial_g2b.py`,
`tests/backend/test_p1_rx_data_truth_lock.py::test_road_name_and_district_geographic_truth_are_never_mismatched_in_either_profile`.

## 2. Project status vs. reference date (HD-05)

**Rule:** `status` must agree with `derive_project_status(planned_start,
planned_end, reference_date=2025-06-15)`: `start > ref` → planned;
`start <= ref <= end` → in_progress; `end < ref` → completed.

13 of the 30 baseline projects (shared with `extended_demo`) had a stale
status:

| Project | Window | Before | After |
|---|---|---|---|
| P003 | 2025-05-01 to 2025-07-31 | planned | in_progress |
| P004 | 2025-02-10 to 2025-05-10 | in_progress | completed |
| P006 | 2025-06-01 to 2025-10-31 | planned | in_progress |
| P007 | 2025-01-15 to 2025-04-15 | in_progress | completed |
| P009 | 2025-04-01 to 2025-05-30 | planned | completed |
| P012 | 2025-06-15 to 2025-09-15 | planned | in_progress |
| P014 | 2025-04-10 to 2025-05-10 | in_progress | completed |
| P017 | 2025-04-01 to 2025-07-01 | planned | in_progress |
| P019 | 2025-05-01 to 2025-06-01 | planned | completed |
| P022 | 2025-05-15 to 2025-08-15 | planned | in_progress |
| P023 | 2025-06-01 to 2025-11-30 | planned | in_progress |
| P027 | 2025-05-01 to 2025-08-31 | planned | in_progress |
| P030 | 2025-06-01 to 2025-07-31 | planned | in_progress |

A further 8 `extended_demo`-only projects were corrected the same way
(not itemized here; see the CSV diff at commit `3ff29bf`). **P007** in
particular was the prior jury-journey's coordination-story anchor: its
"in_progress" status was two months stale past its planned end — an
in-product example of exactly the kind of contradiction this whole batch
exists to remove.

**Locked by:** `tests/backend/test_baseline_contracts.py`,
`tests/backend/test_extended_demo_profile.py`,
`tests/backend/test_p1_rx_data_truth_lock.py::test_every_project_status_matches_its_planned_window_in_both_profiles`.

## 3. Road surface age vs. last maintenance (HD-06)

**Rule:** `surface_age_years` must agree with years elapsed between
`last_maintenance` and the reference date (whole-year buckets, 1-year
tolerance).

All 20 roads (12 baseline + 8 `extended_demo`-only) were recomputed from
`last_maintenance`, replacing self-contradicted stored values:

| Road | last_maintenance | Before (years) | After (years) |
|---|---|---|---|
| R001 | 2023-02-01 | 3 | 2 |
| R002 | 2023-11-20 | 5 | 2 |
| R003 | 2022-08-10 | 7 | 3 |
| R004 | 2024-06-01 | 2 | 1 |
| R005 | 2024-03-22 | 4 | 1 |
| R006 | 2023-11-01 | 6 | 2 |
| R007 | 2022-08-01 | 8 | 3 |
| R008 | 2023-10-01 | 4 | 2 |
| R009 | 2025-02-18 | 1 | 0 |
| R010 | 2020-07-25 | 9 | 5 |
| R011 | 2024-09-01 | 5 | 1 |
| R012 | 2024-11-05 | 3 | 1 |

(`extended_demo`-only R013–R020 corrected the same way; the most visible
case was R013, whose stored 12 years directly contradicted a
maintenance date roughly 6 years before the reference date.)

Display wording was rewritten alongside this fix
(`format_road_age_ar` / `surfaceAgeRegisteredLabelAr`) to use correct
Arabic number agreement instead of the previous blanket "N سنة" pattern.

**Locked by:** `tests/backend/test_uri_engine.py`,
`tests/backend/test_p1_rx_data_truth_lock.py::test_every_road_surface_age_matches_its_last_maintenance_in_both_profiles`.

## 4. Complaint dates after the reference date

8 `extended_demo`-only complaints (`C137`–`C144`) were dated after the
2025-06-15 reference date — a complaint the model claims already happened
cannot postdate the clock the whole model runs against. Redated 24 days
earlier, into the valid window.

## 5. Recalculated scores (documented, not force-preserved)

Every correction above changes engine inputs, so scores shift. Per the
master prompt's explicit rule ("no old demo score preserved by
manipulating the engine"), no formula, weight, or threshold was touched
to keep a prior number stable — the shift is the honest consequence of
fixing the data, and is reported rather than hidden:

| Case | Metric | Before | After |
|---|---|---|---|
| R003 | URI | 53 | 61 |
| R013 | URI | 44 | 51 |
| P007 | UII | 44 | 44 (unchanged) |
| P008 | UII | 42 | 38 |
| P031 | UII | 70 | 68 |
| P007+P008 | UOI | 75 | 74 |
| P031+P039 | UOI | 85 (Critical) | 84 (Strong — moves out of Critical) |

The full recalculation, including the new R001/P001/P002 jury candidates
that replace the R003/P007+P008/P031/R013 anchors above, is in
`P1_RX_RECALCULATED_CASES.md` / `.csv` (the mandatory recalculation
checkpoint deliverable, approved before Commit F).

## 6. What was deliberately not changed

- **Road class/lane-count plausibility** for R006/R007/R010 (real
  arterials stored with `collector`/`local` road_type) — not a
  user-facing claim this batch's scope covers; flagged for a future pass.
- **Raw geometry length-ratio and closing-loop polyline artifacts** in
  `road_geometry.csv` — pre-existing geometry quality issues, not
  something this batch's HD list authorized fabricating a fix for.
- **`spatial_source_manifest.json` match_confidence overstatement** (it
  marks R003 `HIGH` confidence despite the road being generalized above)
  — the manifest is a separate provenance-tracking artifact from an
  earlier geometry-sourcing pass; its own confidence field was not
  corrected in this batch, since doing so was outside the locked HD
  scope and risked touching a file the master prompt did not authorize
  editing. Noted here so it is not mistaken for a live, trustworthy
  signal if read directly.
- **URI/UII/UOI formulas, weights, and band thresholds** — untouched
  throughout; every score change above is a consequence of corrected
  inputs, never of a changed formula.
