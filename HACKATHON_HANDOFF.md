# Rased / UrbanOS — Final Hackathon Handoff

## Git checkpoint

- Branch: `stage/prompt-3-final-product-freeze`
- Parent sprint checkpoint: `1525bfe`
- Prompt 3 product commits:
  - `ddad776` — `feat(product): harden decision truth and spatial evidence`
  - `20be07c` — `feat(frontend): freeze final decision cockpit journey`
- Delivery documentation is the final checkpoint commit created after this file.
- `frontend/screenshots/full-product-audit/` is inherited untracked evidence and was not modified.
- `frontend/screenshots/final/` contains the new 34-image local evidence suite and remains intentionally untracked because it is approximately 30 MB.

## Final product architecture

The React/TypeScript/Vite frontend is an Arabic-first, fully RTL municipal decision cockpit. URL state restores neutral, entity, coordination pair, filters, layers, evidence tab, and judge mode. A typed `CockpitCase` connects shareable identity to resolved backend evidence.

FastAPI exposes repositories, geographic responses, decision insights, and deterministic URI/UII/UOI services. The protected `baseline` data profile remains the default; `extended_demo` expands deterministic presentation coverage to 20 roads, 55 projects, 36 facilities, and 12 approximate district extents.

Leaflet renders TomTom tiles, live traffic evidence, incidents, routes, and Rased overlays. A resilient SVG schematic renders the same case relationships when TomTom is disabled or unconfigured.

## Stage 4 — Riyadh Light visual redesign

The interface was transformed from the previous dark, neon, cyan command
theme to **RASED Civic Intelligence — Riyadh Light**: a warm, institutional,
Arabic-first light identity. The redesign is visual and information-hierarchy
only; no business logic, formula, score, schema, URL-state, geometry, or
disclosure was changed.

- **Design tokens** (`src/styles/tokens.css`): the canonical `--rased-*` token
  layer was re-pointed from the dark palette to the Riyadh Light palette —
  app canvas `#F7F5F0`, content `#FCFBF8`, surfaces `#FFFEFB`/`#F2EEE6`/
  `#F2E9D8`, green-ink text `#1E2925`/`#6F7975`, urban-green brand `#347563`
  with deep green `#1F4E42`, Saudi sand `#C9AE7C`, and the full operational
  status set. The spec's semantic aliases (`--bg-app`, `--surface-primary`,
  status/sand tokens) are exposed alongside them. Surfaces are solid (no
  gradient), shadows are subtle and warm, the focus ring is green, and
  operational radii are capped at 16px.
- **Primitives** (`src/styles/primitives.css`): gradient/glow buttons replaced
  with solid green buttons; danger/badge/skeleton treatments moved onto tokens.
- **Shell & identity**: the radar mark (a prohibited motif) was replaced with
  an original RASED civic symbol (curved road + decision node + monitoring
  point, echoing the letter ر). An original, decorative Riyadh skyline
  illustration (Kingdom Centre, towers, palms, roads, planning geometry) sits
  quietly in the expanded navigation rail and is hidden from assistive tech.
  No external or copyrighted assets are used.
- **Map**: the TomTom Orbis base moved to the light `street-light` style; RASED
  overlays follow the spec palette (normal road `#347563`, needs-review
  `#E49A24`, critical `#E3544A`, selected road `#1F4E42` with white outline,
  facility `#438B75`, project `#7868A6`, priority `#D97825`, coordination
  `#5277A8`); impact zones use direct-coral / high-orange / extended-sand /
  road-corridor language. The SVG schematic fallback and all source-aligned
  geometry rules are preserved.
- **Journeys**: overview, road file, project impact, coordination, map
  evidence, pilot readiness, the pre-execution assessment and
  resident-communication panels were moved from the dark slate/cyan Tailwind
  scale to Riyadh Light tokens, preserving the summary-first / decision-first
  structure.
- IBM Plex Sans Arabic remains the Arabic-first type family.

Target branch for this stage: `stage/riyadh-light-visual-redesign`.

## Stage 4b — Navigation, landing, and cockpit-layout correction

A follow-up structural correction to the product flow and the cockpit top
area (no backend, scoring, geometry, or disclosure changes):

- **Product entry flow** is now Welcome → Operational Overview → Map/case.
  A durable `view` param was added to the cockpit URL state (parse/serialize),
  serialized only when it differs from the natural default, so canonical case
  deep links (`?entity=road:R003`) stay byte-for-byte stable. With no selection
  the root shows the Welcome page; a selection, judge mode, or an entity/pair
  deep link resolves straight to the Map workspace and bypasses Welcome. Step
  is derived from the URL (durable across refresh, Back/Forward).
- **Welcome page** (`WelcomePage`, a real page, not a modal): Arabic RTL hero
  with the approved heading, supporting statement, primary/secondary entry
  actions, product-truth statement, three capabilities, and a prototype status
  label, anchored by a prominent, recognizable Kingdom Centre / Riyadh skyline
  (~40% of the desktop hero, compact on mobile, decorative/aria-hidden).
- **Operational Overview** precedes the map, keeps its lead-case decision-first
  layout, and gains a "فتح الخريطة التشغيلية" action plus a small Riyadh
  identity motif. The RASED logo returns to the Overview from internal pages.
- **Cockpit collision fix**: the selected-case summary, KPI strip, and map
  toolbar now live in a normal-flow central workspace header above the map
  (no absolute overlays, no z-index patching). The map fills the remaining
  height; only genuine map-native controls stay absolute inside the map. The
  KPI strip is a single compact row that scrolls horizontally when tight, and
  at ≤1365px the header clears the collapsed rail while the map extends beneath
  the rail/drawer overlays.
- The modal `WelcomeLayer` and its dead CSS were removed; `WelcomePage` tests
  and a URL `view` round-trip were added.

## Protected contracts

Do not change without a separately controlled stage:

- URI, UII, and UOI formulas, weights, bands, Pydantic schemas, or existing API response shapes.
- Baseline data and stable entity IDs.
- `CockpitCase`, URL serialization, browser history, refresh, back/forward, filters, layers, and deep links.
- Arabic RTL direction, human approval semantics, disabled resident delivery, and disabled prototype approval.
- TomTom as additional live evidence only; it must not feed the three Rased formulas.
- Source-aligned geometry policy and the schematic fallback.
- The search/control rail must not auto-collapse after selection; multi-select behavior depends on it.

## Prompt 3 capabilities

- Canonical values and Arabic display names are consistent across map, summary, assessment, and documentation.
- R003 source-aligned road geometry is retained; eight approximate road lines are hidden instead of drawn misleadingly.
- Projects, facilities, clusters, potential impact zones, coordination relations, district exposure, and dynamic legends are case-aware.
- Unified sticky case summary, action-first overview, summary-first road/project/coordination paths, judge mode, and reset are implemented.
- P031 resident communication is fully Arabic, preview-only, and separates future National Address integration.
- Pre-execution assessment leads with road readiness, project impact, coordination, evidence, and the municipal review step.
- Copy and structured RTL print actions are available; approval/write-back remains disabled.
- Readiness, measurement, and ten-week pilot content is lazily loaded.
- Skip navigation, focus treatments, semantic controls, dialog labeling, reduced-motion support, responsive RTL, and print styling are retained.

## Canonical demo cases

- R003 طريق أبي بكر الصديق: URI **53**, Poor / تحتاج مراجعة — `/cockpit?entity=road:R003`.
- P007 تحسين تقاطعات + P008 إصلاح خط رئيسي: UOI **75**, Strong / مرتفعة — `/cockpit?pair=P007,P008`.
- P031 توسعة الطريق + R013 المحور الرئيسي بحي العارض: UII **70**, URI **44**, estimated radius **1,484 m**, **2** districts, **7** sensitive facilities — `/cockpit?entity=project:P031`.
- Strongest P031 coordination pair: P031 + P039, UOI **85**, Critical.

See `FINAL_DEMO_CASES.md` for evidence components and truth boundaries.

## Performance

The full 1,485-theoretical-pair UOI batch previously took 244.429 s cold. Backend request-local memoization and service caching reduce it to 7.063 s cold and 0.018 s warm. Ordinary map selection no longer requests `/api/uoi/all`; it loads a direct pair or the selected project’s candidates. Formulas and canonical scores are unchanged.

Production output: main JS 418.33 kB (116.17 kB gzip), TomTom chunk 164.36 kB (48.57 kB gzip), delivery-readiness chunk 6.85 kB (2.10 kB gzip), CSS 114.02 kB.

## Validation checkpoint

Re-run after the Stage 4b navigation and cockpit-layout correction:

- Frontend app typecheck: pass.
- Frontend Node typecheck: pass.
- Frontend tests: 20 files, 87/87 pass (removed 2 modal WelcomeLayer tests;
  added WelcomePage tests and an Operational-Overview entry test).
- Frontend lint: pass with the same six pre-existing Fast Refresh warnings.
- Frontend production build: pass — main JS 427.52 kB (116.93 kB gzip),
  TomTom chunk 164.38 kB (48.56 kB gzip), delivery-readiness chunk 6.85 kB
  (2.10 kB gzip), CSS 97.10 kB (17.15 kB gzip) + TomTom CSS 15.09 kB.
- Browser: Welcome (desktop + mobile), Operational Overview, Map workspace at
  1920×1080 / 1440×900 / 1366×768, R003 and P031 cases, and mobile 390×844
  verified. Welcome precedes the map; the case-summary header, KPI strip, and
  map appear in the correct vertical order with no top overlap; the R003 deep
  link bypasses Welcome and keeps URI 53/100; the SVG fallback is active
  (TomTom tiles unreachable in the sandbox). No console JS errors (only blocked
  external font/tile requests); correct Arabic RTL, no horizontal overflow.
- Backend full suite: 292/292 pass (unchanged — no backend code was modified).
- Targeted architecture, URI, UII, UOI, extended-profile, health, geographic, and spatial suite: 174/174 pass.
- Test-order caveat: running that targeted group without the architecture bootstrap first yields one isolation failure because the URI shape test reads the global graph store before building it. The full 292-test suite and the bootstrapped targeted suite pass; future hardening should make that fixture independent.
- `git diff --check`: pass.
- Browser: canonical deep links, live TomTom map, focused selections, judge mode, mobile 390×844, keyless fallback, copy/print affordances, and Arabic RTL were exercised.

## Run commands

Backend:

```powershell
cd backend
$env:RASED_DATA_PROFILE='extended_demo'
$env:RASED_ALLOWED_ORIGINS='http://localhost:3000'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Frontend:

```powershell
cd frontend
$env:VITE_API_BASE_URL='http://localhost:8000'
$env:VITE_RASED_DATA_PROFILE='extended_demo'
npm.cmd run dev -- --host 127.0.0.1 --port 3000
```

Set `VITE_TOMTOM_API_KEY` locally for TomTom. Set `VITE_TOMTOM_ENABLED=false` to demonstrate the fallback. Never commit credentials.

Validation:

```powershell
cd frontend
npm.cmd run typecheck:app
npm.cmd run typecheck:node
npm.cmd run test
npm.cmd run lint
npm.cmd run build

cd ..\backend
.\.venv\Scripts\python.exe -m pytest ..\tests

cd ..
git diff --check
git status --short --branch
```

## Evidence and delivery documents

- `FINAL_DEMO_CASES.md`
- `PERFORMANCE_REPORT.md`
- `DEMO_RUNBOOK.md`
- `FINAL_PRODUCT_REFERENCE.md`
- `RELEASE_CHECKLIST.md`
- `SCREENSHOT_INDEX.md`
- `frontend/screenshots/final/`

## Known limitations and future integration

- No Balady, official permit, National Address, SMS, authentication/authorization, audit, or production municipal workflow integration exists.
- Project, facility, complaint, traffic-observation, and extended-profile data is deterministic prototype data.
- District extents and impact zones are approximate and require authoritative GIS and field calibration.
- R013 has only approximate derived geometry; its line is hidden on the map until defensible geometry exists.
- TomTom requires a local credential, network availability, and quota.
- Process-local caches have no distributed invalidation or production load evidence.
- The coordination overview still exposes the complete specialist review surface and can be dense; the canonical map pair is the presentation path.
- The legacy detailed project-impact surface still contains raw backend technical text in advanced content. Canonical judge screenshots use the polished map drawer and assessment where decision language is Arabic and source-qualified.
- One backend URI test has an order-dependent global graph-store fixture when executed outside the normal full-suite/bootstrap order.

The next task should be a controlled pilot-integration stage: authoritative project/GIS ingestion, identity and governance design, and field calibration. It should not alter scoring or presentation contracts until evidence supports a versioned change.
