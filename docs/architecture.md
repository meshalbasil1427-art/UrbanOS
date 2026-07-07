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
| GET    | /docs            | Swagger UI         |
| GET    | /redoc           | ReDoc              |
