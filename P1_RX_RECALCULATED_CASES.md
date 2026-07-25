# P1-RX Recalculated Cases — Mandatory Recalculation Checkpoint

Audit ID: P1RX-20260725T124905Z. Computed after Commits A–P on branch
`stage/p1-rx-riyadh-reality-lock`, HEAD `00627d2`. Reference date: 2025-06-15.
Profile: `extended_demo` (20 roads / 55 projects / 36 facilities / 12
district-level entities — 8 real OSM districts + 4 declared analysis zones).

**Per the master prompt: this document stops the implementation for human
approval. Commit F (jury journey reconstruction) has not started and will
not start until the candidates below — or an explicit alternative — are
approved.**

---

## 1. Story A — Road condition / readiness

Ranked by URI ascending (lowest = most in need of review) among roads with a
defensible geographic classification.

| Rank | Road | Arabic label | Real/Prototype | Geographic truth | Revised URI | Old anchor |
|---|---|---|---|---|---|---|
| 1 | **R001** | طريق الملك سلمان | Real, verified | Confirmed 86.3% inside Al Narjis | **49 (Poor)** | 53 (was R003) |
| 2 | R013 | محور تحليلي نموذجي ضمن نطاق العرض | Prototype | Declared prototype analysis zone | 51 (Poor) | 44 |
| 3 | R004 | محور تحليلي نموذجي ضمن نطاق العرض | Prototype | Unresolved district (real name stripped) | 52 (Poor) | n/a |

**Factors (R001):** age_score 92 (good — corrected age is only ~2 years),
maintenance_score 53 (moderate), complaint_score 20 (weak — active
complaints), traffic_stress_score 1.1 (weak — heavy congestion),
project_activity_score 30 (weak — active work nearby), facility_criticality
75 (moderate), road_type 80 (arterial). The low URI is driven by traffic
stress and complaint/activity load, not by age or maintenance.

**Recommended final candidate: R001.** It is the only one of the three that
is a real, geometry-confirmed Riyadh road with a real, confirmed district —
no "unresolved district" or "prototype corridor" caveat is needed at all.
It is also the single weakest URI score in the entire corrected dataset.

**Why jury-safe:** real road, real district, no invented geometry, no
generalized-segment caveat required, weakest reliability score in the model.
**Remaining limitation:** age/complaint/traffic inputs are still model data,
not a live municipal work-order or pavement-condition feed.

---

## 2. Story B — Project with meaningful municipal impact

Ranked by UII descending among the highest-impact projects.

| Rank | Project | Arabic label | Road | Real/Prototype | Temporal truth | Revised UII | Old anchor |
|---|---|---|---|---|---|---|---|
| 1 | **P002** | استبدال خطوط المياه | R001 (real, verified) | Real road | in_progress, consistent (2025-04-15→2025-10-12 spans ref) | **68 (High)** | 44 (was P007) |
| 2 | P010 | توسعة الطريق | R004 (prototype, unresolved district) | Prototype | in_progress, consistent | 68 (High) | n/a |
| 3 | P031 | توسعة الطريق | R013 (prototype analysis zone) | Prototype | planned, consistent (start 2025-07-01 > ref) | 68 (High) | 70 |

**Factors (P002):** direct_traffic_pressure 98.9 (dominant factor — heavy
traffic on R001), duration_severity 100 (long project window),
project_type_severity 80 (pipeline_replacement = excavation tier),
complaint_sensitivity 80, road_criticality 51, facility_exposure 47,
district_concentration 50. Disruption is driven by traffic load and
duration/type, not primarily by facility exposure.

**Recommended final candidate: P002.** It ties the dataset's highest UII
score and, unlike P010/P031, sits on a real, geometry-confirmed road with no
unresolved-district caveat — the strongest "real Riyadh location" story
available among the top-scoring projects. Its status (`in_progress`) is
temporally consistent with the reference date, unlike the former P007
anchor.

**Why jury-safe:** real road, no status contradiction, agency shown as a
generic prototype label (HD-04) rather than a real institution, UII framed
as "أثر المشروع في النطاق البلدي" with its actual factor list, not a
traffic-only claim.
**Remaining limitation:** the project record itself (cost, exact dates,
agency identity) is prototype data; "جهة مياه — نموذج عرض" does not name a
real utility.

---

## 3. Story C — Coordination-review case

Ranked by UOI descending (highest = strongest coordination-review priority;
UOI is a positive-opportunity score, not a conflict score).

| Rank | Pair | Roads | Real/Prototype | Temporal truth | Revised UOI | Old anchor |
|---|---|---|---|---|---|---|
| 1 | P031+P039 | R013+R013 (prototype zone) | Prototype | Both planned, overlapping | **84 (Strong)** | 85 (was Critical) |
| 2 | **P001+P002** | R001+R001 (real, verified) | Real | Both in_progress, fully overlapping (03-01→06-30 / 04-15→10-12) | **79 (Strong)** | n/a |
| 3 | P001+P003 | R001+R001 (real, verified) | Real | Both in_progress, fully overlapping | 78 (Strong) | n/a |

**Factors (P001+P002):** spatial_proximity 100 (same road), temporal_
proximity 100 (fully overlapping windows), shared_district 100 (both
confirmed Al Narjis), combined_disruption 64, fragility_overlap 51,
shared_facility_exposure 40, project_type_compatibility 50.

**Band-boundary note:** P031+P039 dropped from 85 ("Critical") to 84
("Strong") after the road-age and status corrections — it no longer sits in
the top UOI band at all. This is exactly the kind of anchor instability
HD-07 anticipated.

**Recommended final candidate: P001+P002.** Both projects sit on the one
real, geometry- and district-confirmed road in the whole dataset, and both
are genuinely, currently overlapping (`in_progress` at the reference date) —
a fully defensible real-Riyadh coordination story, with no prototype-zone or
unresolved-district caveat needed anywhere in the narrative. It scores only
5 points below the P031+P039 pair and is a Strong-band case either way.

**Why jury-safe:** real road, real district, genuine temporal overlap, no
danger-word band label (UOI_BAND_AR now renders "مرتفعة" for Strong, never
"حرج"), framed as a coordination-review priority, not a confirmed conflict.
**Remaining limitation:** "1,058 زوجًا مرشحًا للفحص" and "37 حالة عالية
الأولوية للمراجعة" (>=70) are the current runtime totals — down from the old
39 anchor by 2, a legitimate consequence of the corrections, not a
hard-coded number.

---

## 4. Six-step Judge Mode — can it retain its existing narrative structure?

**Yes, structurally.** The six-step shape (Overview → Road → Coordination →
Project impact → Pre-execution → Resident communication) does not depend on
which specific IDs fill steps 2–5; `judgeJourney.ts`'s `JudgePreflightInput`
already parameterizes on `hasR003`/`hasP007`/`hasP008`/`hasP031`/`hasR013`
booleans that can be renamed to the approved IDs. Step 5 ("تقييم ما قبل
التنفيذ") currently keys off R013 specifically for the pre-execution/traffic-
evidence framing (Commit D's rewritten "فترات مرورية تستدعي الانتباه" and
"طرق متصلة قريبة في نموذج الشبكة" sections) — this still works with any road
ID, so R001 or R004 can fill that slot too if the recommended road (R001) is
adopted for Step 2, with a *different* road for Step 5 to avoid re-using the
same entity in two steps (R013 or R004 both work). No component rewrite is
required — only anchor-ID and copy updates in Commit F.

## 5. All changed headline scores

| Entity/pair | Old | New | Delta | Reason |
|---|---|---|---|---|
| R003 URI | 53 | 61 | +8 | generalized to prototype segment; age corrected 7y→3y; district unresolved |
| R013 URI | 44 | 51 | +7 | age corrected 12y→6y (last_maintenance-derived) |
| P007 UII | 44 | 44 | 0 | unchanged (UII independent of the project's own status) |
| P008 UII | 42 | 38 | −4 | R003 district correction changed UII district-concentration factor |
| P031 UII | 70 | 68 | −2 | R013 age correction improved road-criticality (URI-derived) input |
| P007+P008 UOI | 75 | 74 | −1 | same district-concentration correction |
| P031+P039 UOI | 85 (Critical) | 84 (Strong) | −1, **band change** | R013 age correction; pair exits the Critical band entirely |
| R001 URI | (not previously an anchor) | 49 | — | now the dataset's single lowest URI |
| P002 UII | (not previously an anchor) | 68 | — | ties the dataset's highest UII |
| P001+P002 UOI | (not previously an anchor) | 79 | — | second-highest UOI in the dataset |
| UOI candidate pairs (>=70) | 39 | 37 | −2 | corrected geometry/status/age shifted several pairs across the threshold |
| UOI total evaluated pairs | 1,058 | 1,058 | 0 | gating logic itself was not changed; this number is coincidentally unchanged |

## 6. Old anchors that are no longer safe

- **R003** — no longer a real Riyadh road in this product (see §7). Its URI
  also moved (53→61) and its band changed (Poor→Fair).
- **P007+P008** — P007's status was corrected from `in_progress` to
  `completed` (it had genuinely ended two months before the reference date);
  the pair's UOI also shifted (75→74). The pair no longer illustrates an
  "active" coordination case.
- **P031/R013** — R013's age correction changed P031's UII (70→68) and moved
  the flagship P031+P039 pair out of the "Critical" UOI band. The narrative
  itself (a project on an admittedly-prototype corridor) was already
  disclosed as prototype and remains internally consistent — this anchor
  did not fail on truth grounds, only on score stability.

## 7. Can R003 truthfully remain a real Riyadh road?

**No, not in this implementation.** Per the master prompt's explicit
instruction: retain R003's real identity "only if a defensible geometry can
be reproduced from evidence already cited in the audit package or from an
authoritative source recorded in the source register." The audit's source
register (16) lists narrative/descriptive sources for Abu Bakr Al Siddiq
Road (Wikipedia, an SPA news item, an RCRC project page) but no coordinate
or way-level geometry data reproducible without live GIS/OSM access, which
was not available in this sandboxed environment. Per the master prompt's
explicit fallback ("If verified geometry cannot be implemented
deterministically, remove the real-road and Al Sahafa claims... treat it as
a prototype analytical segment"), R003 was generalized in Commit C. It was
**not** relabeled to a different real district (the master prompt's
explicitly forbidden shortcut) — its district is now the honest
"Unresolved Analytical Segment — R003" sentinel.

## 8. Do P007/P008 or P031/R013 remain viable as anchors?

- **P007+P008:** structurally still renders correctly (both projects exist,
  their pairing is still a valid same-road UOI candidate at 74), but P007's
  status correction (in_progress→completed) means the "active coordination
  work" framing the old anchor relied on is no longer true. It **could**
  still be used with re-written copy ("two now-completed/in-progress works
  on the same road"), but P001+P002 (both genuinely `in_progress` today) is
  a strictly stronger, less-caveated replacement on the same real road
  (R001).
- **P031/R013:** remains internally consistent (P031 is `planned`, correctly
  so; R013 is transparently labeled prototype) and can stay in the journey
  if the human reviewer prefers to keep a prototype-corridor case in the
  narrative — but it is no longer the single highest-scoring "Critical"
  pair, and R001-based candidates are available as a fully real alternative
  for every one of the three stories.

## 9. Recommendation

| Story | Recommended candidate | Classification |
|---|---|---|
| Road condition/readiness | **R001** | Real, verified |
| Project municipal impact | **P002** | Real road, verified district |
| Coordination review | **P001+P002** | Real road, verified district |

This set replaces every jury-facing anchor with a fully real, geometry- and
district-confirmed entity, eliminating the "invented geography" and
"contradicted real name" findings from the audit's ten highest-risk items
(00 §"Ten highest-risk findings" #1–#2) at the cost of no longer featuring
the P031/R013 "حي العارض" narrative the original demo was built around.

**Alternative if the human reviewer wants to keep a prototype-corridor story
in the mix:** keep R013/P031/P031+P039 for Steps 4–5 (already internally
consistent and transparently labeled) and use R001/P002/P001+P002 for Steps
2–3 — this is the "does not silently select cases" option and is included
here explicitly rather than assumed.

---

## STOP — awaiting human approval

Per the master prompt: Commit F (jury journey reconstruction) will not
begin until this checkpoint is approved. Reply with:

- `APPROVE RECOMMENDED CASES` to adopt R001 / P002 / P001+P002 for Steps
  2/3/4 (with R013 or R004 filling the Step-5 pre-execution slot), or
- specific candidate IDs from the tables above (e.g. keep R013/P031/
  P031+P039 for continuity with the previous demo), or
- a request for a different candidate not listed here.

No Judge Mode anchors, test expectations, or screenshots have been changed
in this checkpoint. Commits A–P are complete and merged into
`stage/p1-rx-riyadh-reality-lock` (HEAD `00627d2`); Commits F, G, H remain
pending.
