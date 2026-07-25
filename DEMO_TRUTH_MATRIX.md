# Demo Truth Matrix

Source of truth: a live `uvicorn app.main:app` process queried directly per
`RASED_DATA_PROFILE`, reference date `2025-06-15` (`model_reference_date`,
fixed — never wall-clock time). Re-derive at any time with:

```
RASED_DATA_PROFILE=baseline      PYTHONPATH=backend python -m uvicorn app.main:app --port 8000 &
curl -s localhost:8000/api/uri/road/R003 | jq .final_score
```

## Case values

| Case | Metric | baseline | extended_demo | Expected (task spec) | Match |
|---|---|---|---|---|---|
| R003 | URI | 53 | 53 | 53 | ✅ |
| P007 | UII | 44 | 44 | 44 | ✅ |
| P008 | UII | 42 | 42 | 42 | ✅ |
| P007+P008 | UOI | 75 | 75 | 75 | ✅ |
| R013 | URI | *not found (404)* | 44 | 44 | ✅ |
| P031 | UII | *not found (404)* | 70 | 70 | ✅ |
| P031+P039 | UOI | *not found (404, P039 missing)* | 85 | 85 | ✅ |

No value required a discrepancy explanation — every figure the task
specified matches the backend exactly, in both profiles. No engine code,
weight, or threshold was changed to make this true; these are the values the
existing `uri_calculation_service.py` / `uii_calculation_service.py` /
`uoi_calculation_service.py` already produced from the checked-in CSV data.

## Dataset counts (`GET /api/meta/model-context`)

| Profile | roads | projects | facilities | districts |
|---|---|---|---|---|
| baseline | 12 | 30 | 20 | 8 |
| extended_demo | 20 | 55 | 36 | 12 |

Computed live in `GeoService.get_dataset_counts()` from the repositories
actually loaded for the running process — not hard-coded, not cached from a
prior profile.

## Stale hard-coded values search

Searched `frontend/src` and repo-root docs for literal figures that would
contradict the backend (e.g. `R003` paired with `55` instead of `53`, `UII`
paired with `43` instead of `44`/`42`/`70`). None were found. All score
displays in `StageOverviewView.tsx`, `MapEvidenceView.tsx`,
`CaseSummaryBar.tsx`, and the decision/evidence panels read from
`uriByRoadId` / `uiiByProjectId` / `UOIPairResult` fetched from the API, not
from literals.

## Availability truth per profile

| Case | baseline | extended_demo |
|---|---|---|
| R003 documented card (Overview) | shown | shown |
| P007+P008 documented card (Overview) | shown | shown |
| P031 documented card (Overview) | **not rendered** (was previously a disabled card — now removed entirely under baseline) | shown, opens |
| R013 documented card (Overview) | **not rendered** | shown, opens |
| Judge mode (six-step journey) | refuses to start (`preflight.ok === false`); explains R013/P031 unavailable, among any other unmet condition | starts; all six steps resolve |
| Judge step 5 (`تقييم ما قبل التنفيذ`, R013) | n/a (tour blocked) | dialog opens with R013's real reliability/impact data |
| Judge step 6 (`معاينة إشعار السكان`, P031) | n/a (tour blocked) | dialog opens with P031's real project/road/impact-zone/decision data |
| "نطاق تجريبي موسع" badge (MapEvidenceView) | not shown (runtime `data_profile=baseline`) | shown (runtime `data_profile=extended_demo`) |

## `is_live` truth

`is_live` is always `false` from `/api/meta/model-context` — the prototype
model itself is never live, only a fixed reference-date snapshot of CSV
data. The only thing that can be genuinely "live" in this product is a
TomTom map connection, and even that is now truthfully gated: the frontend
only shows "TomTom متصل — بيانات حية" after a real tile load succeeds
(`MapProviderStatus === 'tomtom-live'`), never from API-key presence alone.

## Runtime-vs-build profile truth (P0-C)

Every operational claim about the data profile — the "نطاق تجريبي موسع"
badge, the map's coverage label, and the judge-mode preflight — is now keyed
on `modelContext.data_profile` from the live backend response, threaded
explicitly through `App → MapEvidenceView → MapView → TomTomMap`.
`VITE_RASED_DATA_PROFILE` (the frontend build's *expectation*) is used only
by `profileMismatchMessageAr` for the mismatch comparison; it is never read
by the badge or coverage-label code paths (`isExtendedDemoProfile` was
removed). Verified in `dataProfile.test.ts` with a `vi.stubEnv` +
fresh-module-import scenario forcing `expectedDataProfile=extended_demo`
while asserting the badge still follows a `baseline` runtime — i.e. a
mismatch produces the warning banner but never a false "موسع" claim.
