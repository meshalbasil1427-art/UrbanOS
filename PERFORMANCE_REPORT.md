# Rased / UrbanOS — Performance Report

## Scope and environment

- Profile: `extended_demo` — 20 roads, 55 projects, 36 facilities, 12 approximate district extents.
- Environment: Windows desktop development machine, Python 3.14.2, local FastAPI/Uvicorn and Vite development servers.
- Timing is local wall-clock evidence, not a production SLA or load test.
- The profile has 1,485 theoretical unordered project pairs.

## UOI hotspot

Before optimization, the first `/api/uoi/all` request took **244.429 s**. The engine repeatedly rebuilt road, project, facility, district, URI, and UII context while scoring the batch.

After adding request-local memoization and caching the complete result, the same cold request took **7.063 s** and a warm request took **0.018 s**. Canonical pair lookups are direct and do not require the full pair batch.

| Path | Before | Final cold | Final warm |
|---|---:|---:|---:|
| `/api/uoi/all` | 244.429 s | 7.063 s | 0.018 s |
| `/api/uoi/pair?project_a=P007&project_b=P008` | direct endpoint | sub-second local response | cached dependencies |
| Map selected-case flow | global all-pairs dependency | focused pair/candidate requests | focused pair/candidate requests |

## Execution strategy

- URI and UII results are memoized within a UOI batch.
- Pair results and the complete all-pairs response are cached by the backend service instance.
- The map no longer requests `/api/uoi/all` during ordinary overview, selection, or layer changes.
- A direct coordination URL loads one pair.
- A selected project lazily requests only its candidate set.
- Readiness, impact measurement, and pilot content are code-split from the main interaction path.

The all-pairs endpoint still evaluates the complete valid contract set; no score formula or band threshold changed. Candidate filtering is applied at the frontend request boundary rather than silently removing valid backend results. Canonical results remain R003 URI 53, P007/P008 UOI 75, R013 URI 44, P031 UII 70, and P031/P039 UOI 85.

## Frontend production output

- CSS: 114.02 kB
- Main JavaScript: 418.33 kB (116.17 kB gzip)
- TomTom map chunk: 164.36 kB (48.57 kB gzip)
- Delivery readiness chunk: 6.85 kB (2.10 kB gzip)

## Remaining performance limits

- A cold full-pair batch is still too expensive for a frequent interactive request; it is retained for compatibility and specialist review only.
- Cache scope is process-local and has no distributed invalidation.
- No multi-user load, constrained-network, or production infrastructure benchmark has been run.
- TomTom latency and quotas depend on the external service and configured credential.
