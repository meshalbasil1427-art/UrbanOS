# UrbanOS Backend

FastAPI application following Clean Architecture and the Repository Pattern.

## Architecture

```
app/
├── api/           # HTTP layer (routes, controllers)
├── schemas/       # Pydantic DTOs (API response contracts)
├── services/      # Application / use-case layer
├── repositories/  # Data access abstractions
├── models/        # Internal domain entities
├── graph/         # Knowledge graph node/edge schemas and store
├── data/          # CSV datasets
├── core/          # Config, dependencies, shared infra
└── utils/         # Helpers
```

## Request flow

```
API
 ↓
Schemas / DTOs
 ↓
Services
 ↓
Repositories
 ↓
CSV Data
```

On startup, `DataIntegrityService` validates that all `road_id` foreign keys
in projects, complaints, facilities, traffic, and road adjacency datasets
reference existing roads. The application will not start if validation fails.

## Chapter 3 — Urban Knowledge Graph

```
Urban OS Data Layer
 ↓
Services
 ↓
GraphConstructionService
 ↓
NetworkX MultiDiGraph
 ↓
GraphQueryService / GraphValidationService
 ↓
Graph APIs
```

This chapter does **not** implement URI, UII, UOI, optimization, policy,
simulation, frontend, or LLM.

### Node ID convention

- `road:{road_id}`
- `project:{project_id}`
- `complaint:{complaint_id}`
- `facility:{facility_id}`
- `traffic:{road_id}:{hour}` (no date column in traffic.csv)
- `district:{district_name}`

### Graph rebuild atomicity

`GraphRegistryService.rebuild()` builds a new graph in a local variable,
validates it, and only then swaps the active graph reference in `GraphStore`.
Failed rebuilds leave the previous graph untouched.

### Query traversal

`get_neighbors` and `get_subgraph` use undirected traversal by default
(union of predecessors and successors). Edge direction is preserved in DTOs.
`shortest_path` defaults to undirected unless `directed=true`.

## Phase 3.5 — Pre-URI Hardening

- Graph validation DTOs (`GraphValidationIssue`, `GraphValidationReport`) live in `schemas/graph.py`.
- Graph services import schemas; schemas do not import services.
- CPU-heavy graph operations (`/api/graph/stats`, `/api/graph/validate`, `POST /api/graph/rebuild`) cross the async boundary via `run_in_threadpool`.
- `GraphQueryService` and `GraphValidationService` are read-only and use `read_only_graph` guards to prevent mutation of the active graph.

## Chapter 4 — URI Engine (Urban Reliability Index)

```
Urban OS
 ↓
Knowledge Graph
 ↓
URI Engine
```

- URI is a deterministic, heuristic, point-in-time road reliability score from 0 to 100.
- URI weights and thresholds are configurable constants in `core/uri_config.py`.
- URI is not statistically fitted and does not mutate the knowledge graph.
- URI returns integer scores with band classification to avoid fake precision.
- URI is one decision layer before future UII, UOI, and Optimization phases.

## Chapter 5 — UII Engine (Urban Impact Index)

```
Urban OS
 ↓
Knowledge Graph
 ↓
URI Engine
 ↓
UII Engine
```

- UII measures the disruption of a single infrastructure project.
- UII is calculated per `project_id` only; there is no road-level UII endpoint.
- UII does not measure road reliability — URI does that via `RoadCriticalityScore`.
- UII uses URI as one input and passes `exclude_project_id` to avoid self-inflation.
- UII counts overlapping or co-located projects only as a raw district density signal.
- UII does not recommend merging, rescheduling, or coordinating projects.
- UOI Engine is responsible for coordination opportunity analysis in a later phase.
- UII weights are heuristic and configurable in `core/uii_config.py`.
- UII is not statistically fitted and does not mutate the knowledge graph.
- UII is deterministic, transparent, explainable, and testable.

### Phase 5.5 — Batch Snapshot Consistency

Graph rebuild uses atomic reference swap: `GraphConstructionService.build_graph()` creates a new `MultiDiGraph`, and `GraphStore.swap_graph()` assigns it as the active reference without mutating prior graph objects.

Batch calculations such as `calculate_uii_all` capture one graph reference at batch start and pass it through all project calculations and nested URI reads. This prevents mixed old/new graph reads if a rebuild occurs mid-batch.

This hardening prepares the system for UOI cross-project comparison.

## Chapter 6 — UOI Engine (Coordination Opportunity Index)

```
Urban OS
 ↓
Knowledge Graph
 ↓
URI Engine
 ↓
UII Engine
 ↓
UOI Engine
```

- UOI detects coordination opportunity between **project pairs only** (`project_id_a` + `project_id_b`).
- UOI does **not** merge, reschedule, optimize, cluster, or produce an execution plan.
- UOI is a transparent heuristic scoring engine, not an optimization engine.
- UOI reads through existing services only: `GraphQueryService`, `UIICalculationService`, and `URICalculationService`.
- UOI does not mutate the knowledge graph.
- `ProjectTypeCompatibilityScore` uses a heuristic tier matrix, not empirical compatibility data. All 20 mock-dataset `project_type` values are explicitly mapped in `core/uoi_config.py`.
- `SharedFacilityExposureScore` awards 20 points per shared facility, caps at 60, and returns that capped raw score directly (range `[0, 60]`). It is not normalized to `[0, 100]` like the other six sub-scores.
- Candidate gating keeps expensive UII/URI scoring bounded before full pairwise evaluation.
- `OVERLAPS_WITH` may be used only as a cheap candidate gate signal; it is not an independent weighted sub-score.
- At city scale, production deployment would need spatial/temporal indexing instead of naive full pairwise enumeration.
- UOI weights are configurable in `core/uoi_config.py`.
- Batch `calculate_uoi_all` captures one graph snapshot at batch start and threads it through nested UII/URI reads (Phase 5.5 pattern).

## Chapter 7 — Municipal Decision Support Layer

```
Urban OS
 ↓
Knowledge Graph
 ↓
URI Engine
 ↓
UII Engine
 ↓
UOI Engine
 ↓
Municipal Decision Support Layer
```

The Municipal Decision Support Layer applies deterministic rules to existing URI/UII/UOI scores. It introduces no new scoring formulas. Every non-normal flag is traceable to a specific index value and an existing band threshold. This layer flags items for municipal review; it does not merge, reschedule, optimize, route, or produce an execution plan.

- Thresholds in `core/decision_config.py` are prototype heuristics reused from existing URI/UII/UOI band boundaries.
- Flags are review signals for municipal officers, not automated decisions.
- No ML, LLM, solver, scheduling, routing, clustering, or optimization logic is used.
- The overview endpoint supports operational awareness; it is not a final decision list.
- Batch `get_decision_overview` captures one graph snapshot at batch start and threads it through nested URI/UII/UOI reads.

## Chapter 8 — Geospatial & Presentation Readiness

```
Urban OS Data Layer
 ↓
Sidecar Geospatial CSVs
 ↓
Geo Repositories / GeoService
 ↓
/api/geo/*
```

- Chapter 8 adds sidecar geospatial CSVs and read-only `/api/geo/*` endpoints for future Riyadh Map MVP readiness.
- Existing operational CSVs (`roads.csv`, `projects.csv`, `facilities.csv`, etc.) are unchanged.
- URI, UII, UOI, and Decision Support layers are unchanged.
- Geometry is not added to Knowledge Graph node schemas (`RoadNode`, `ProjectNode`, `FacilityNode`, `DistrictNode`).
- All geospatial data uses `source_type = prototype_mock` and `accuracy_level = approximate`; this is not survey-grade GIS.
- Road LineString coordinate order is **[longitude, latitude]** (GeoJSON-compatible).
- Project and facility points use explicit `lat` / `lng` columns in sidecar CSVs (not derived at runtime).
- District geometry in Chapter 8 is **centroid-only** (no polygons).
- `source_type` and `accuracy_level` are enum-constrained at CSV load time.
- Future official or open data can replace sidecar CSV contents without changing `geo_service.py`, `schemas/geo.py`, or `/api/geo/*` contracts.
- External ID mapping CSVs and Open Data Adapter integration are deferred to a later chapter.

## Run

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## Endpoints

| Method | Path             | Description        |
|--------|------------------|--------------------|
| GET    | /health          | Health check       |
| GET    | /api/roads       | Road segments      |
| GET    | /api/projects    | Infrastructure projects |
| GET    | /api/complaints  | Citizen complaints |
| GET    | /api/facilities  | Critical facilities |
| GET    | /api/traffic     | Traffic observations |
| GET    | /api/road-adjacency | Road topology links |
| GET    | /api/graph/stats | Graph statistics |
| GET    | /api/graph/validate | Graph validation report |
| GET    | /api/graph/node/{node_id}/neighbors | Node neighbors |
| GET    | /api/graph/node/{node_id}/subgraph | Ego subgraph |
| GET    | /api/graph/path  | Shortest path |
| GET    | /api/graph/edges/{edge_type} | Edges by type |
| POST   | /api/graph/rebuild | Rebuild graph |
| GET    | /api/uri/road/{road_id} | Urban Reliability Index for one road |
| GET    | /api/uri/all | Urban Reliability Index for all roads |
| GET    | /api/uii/project/{project_id} | Urban Impact Index for one project |
| GET    | /api/uii/all | Urban Impact Index for all projects |
| GET    | /api/uoi/pair | Coordination Opportunity Index for one project pair |
| GET    | /api/uoi/project/{project_id}/candidates | Top pairwise coordination opportunities for one project |
| GET    | /api/uoi/all | Coordination Opportunity Index for all gated-in project pairs |
| GET    | /api/decision/project/{project_id} | Municipal review flags for one project |
| GET    | /api/decision/road/{road_id} | Municipal review flags for one road |
| GET    | /api/decision/coordination | Municipal review flags for one project pair |
| GET    | /api/decision/overview | Municipal review overview across projects, roads, and coordination pairs |
| GET    | /api/geo/roads | Map-ready geometry for all roads |
| GET    | /api/geo/road/{road_id} | Map-ready geometry for one road |
| GET    | /api/geo/projects | Map-ready locations for all projects |
| GET    | /api/geo/project/{project_id} | Map-ready location for one project |
| GET    | /api/geo/facilities | Map-ready locations for all facilities |
| GET    | /api/geo/facility/{facility_id} | Map-ready location for one facility |
| GET    | /api/geo/districts | Map-ready centroids for all districts |
| GET    | /api/geo/district/{district_name} | Map-ready centroid for one district |
| GET    | /api/geo/overview | Combined map-ready geospatial layers |
| GET    | /docs            | Swagger UI         |
| GET    | /redoc           | ReDoc              |
