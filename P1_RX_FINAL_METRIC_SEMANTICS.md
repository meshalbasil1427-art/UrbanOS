# P1-RX — Final Metric Semantics

Authoritative definition of every score RASED shows a municipal reviewer.
Written so a non-technical jury member can read "why this number" without
any engineering vocabulary leaking into the product itself (HD rule:
no technical term in the user journey). Source of truth is the backend
engine code — this document is a plain-language mirror of it, not a
separate spec the code must match.

## URI — Urban Reliability Index (per road)

**Question it answers:** how reliable/well-maintained is this specific
road right now, given its age, maintenance history, complaints, and
current work? **Higher is better.** 0–100.

- **Computed by:** `app/services/uri_calculation_service.py`
  (`URICalculationService.calculate_uri_for_road`).
- **Inputs (weighted factors):** surface age, time since last
  maintenance, resident complaint volume, traffic pressure, active
  project disruption on the road, nearby facility exposure, road-type
  baseline.
- **Bands** (`app/core/uri_config.py::URI_BANDS`), with the exact wording
  `roadReliabilityStatusAr` shows the reviewer (`frontend/src/lib/mapCopy.ts`):

  | Band | Score range | Arabic wording shown to the reviewer |
  |---|---|---|
  | Excellent | 90–100 | حالة ممتازة |
  | Good | 75–89 | حالة جيدة |
  | Fair | 60–74 | حالة مقبولة |
  | Poor | 40–59 | ضعيفة وتحتاج مراجعة |
  | Critical | 0–39 | حرجة وتحتاج مراجعة |

- **What it is not:** not a live sensor reading, not a structural
  engineering inspection result, not a prediction of failure date.

## UII — Urban Impact Index (per project)

**Question it answers:** how disruptive is this project to the road and
its surrounding area? **Higher is worse** (more disruption, not more
value) — the opposite polarity from URI, which is why the product never
mixes the two into one "score" without naming which one it is.

- **Computed by:** `app/services/uii_calculation_service.py`
  (`UIICalculationService.calculate_uii_for_project`).
- **Inputs (weighted factors):** the affected road's own criticality
  (`100 - URI`, so a fragile road amplifies project impact), direct and
  adjacent traffic load, nearby facility exposure, project duration,
  project-type severity, and resident complaint sensitivity.
- **Bands** (`app/core/uii_config.py::UII_BANDS`), with the exact wording
  `projectImpactStatusAr` shows the reviewer (`frontend/src/lib/mapCopy.ts`):

  | Band | Score range | Arabic wording shown to the reviewer |
  |---|---|---|
  | Low | 0–24 | منخفض |
  | Moderate | 25–49 | متوسط |
  | High | 50–69 | مرتفع |
  | Severe | 70–84 | شديد |
  | Critical | 85–100 | حرج |

- **What it is not:** not a danger score for the public, not a
  probability of an incident, not a completion-risk estimate.

## UOI — Urban Coordination Opportunity Index (per project pair)

**Question it answers:** how strong is the case for the two responsible
agencies to review their timing together before independent execution?
**Higher = stronger positive coordination opportunity.** This is
deliberately *not* a conflict/danger score — HD-08 in this batch removed
every "تعارض" (conflict) / "كشف تعارض" (conflict detection) framing from
UOI copy, because the metric does not detect an actual scheduling
collision; it flags a *candidate* worth a human look.

- **Computed by:** `app/services/uoi_calculation_service.py`
  (`UOICalculationService.calculate_uoi_pair` /
  `calculate_uoi_all`).
- **Inputs (weighted factors):** spatial proximity, temporal window
  overlap, shared district, each project's own disruption (its UII),
  and the affected road's fragility (its URI).
- **Bands** (`app/core/uoi_config.py::UOI_BANDS`), with the exact wording
  from `UOI_BAND_AR` (`frontend/src/lib/displayLabels.ts`) — Commit E
  corrected the Critical-band label from the technical-sounding "حرج" to
  "مرتفعة جدًا", matching the "higher = stronger opportunity" polarity
  instead of implying danger:

  | Band | Score range | Arabic wording shown to the reviewer |
  |---|---|---|
  | Low | 0–24 | منخفضة |
  | Moderate | 25–49 | متوسطة |
  | High | 50–69 | عالية |
  | Strong | 70–84 | مرتفعة |
  | Critical | 85–100 | مرتفعة جدًا |

- **Candidate vs. high-priority (HD-10):** every valid project pair in
  the dataset is a *candidate* for review — the UI must never claim a
  fixed total ("1,058 candidate pairs, 39 flagged") as if that count
  were a stable product fact, since it scales with however many
  projects the active data profile happens to contain. Instead
  `ProjectConflictsView.tsx` labels the general set "أزواج مرشحة للفحص"
  (candidate pairs for review) and separately calls out only the
  pairs actually crossing the Strong/Critical threshold as "حالة عالية
  الأولوية للمراجعة (70 فأكثر)" (high-priority case, 70 or above) — a
  relationship expressed in *rule* terms (the threshold), not a
  hardcoded count.
- **What it is not:** not a conflict-detection system, not scheduling
  authority, not an execution-window recommendation (HD-09 — see
  below).

## Cross-cutting rules that hold for all three metrics

- **Reference date:** every score is computed against the fixed
  prototype clock `model_reference_date = 2025-06-15`
  (`app/core/config.py::Settings.model_reference_date`), never
  wall-clock "today" — verified by `tests/backend/test_model_reference_date.py`
  and reasserted for the corrected data by
  `tests/backend/test_p1_rx_data_truth_lock.py`.
- **No execution-window or scheduling claim (HD-09):** neither UII nor
  UOI ever proposes *when* work should happen, only *whether* a human
  review is warranted. `preliminaryExecutionUtils.ts` explicitly returns
  `NO_RELIABLE_TIMING_SUGGESTION_AR` rather than inventing a suggested
  start/end window.
- **No routing/alternative-path claim:** the product never claims to
  have computed diversion routes; `buildNearbyNetworkRoads` lists
  adjacent network roads as context only, captioned
  `NEARBY_NETWORK_ROADS_CAVEAT_AR`, never as a routing recommendation.
- **Decision flags are deterministic rules on top of these scores**
  (`DecisionSupportService` — `FragileRoadImpactFlag`,
  `TrafficManagementReviewFlag`, `PublicCommunicationPriorityFlag`,
  `CoordinationReviewFlag`, `MonitoringPriorityFlag`,
  `NormalMonitoringFlag`), each guarded by a forbidden-verb check
  (`FORBIDDEN_DECISION_EXPLANATION_TERMS`) so no explanation implies
  RASED itself approved, scheduled, or assigned anything — it always
  recommends a *human* review action.
