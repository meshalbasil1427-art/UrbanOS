# Rased / UrbanOS — Final Product Reference

## Product definition

Rased is an Arabic-first municipal decision-support cockpit for reviewing infrastructure work before excavation. It connects roads, projects, facilities, complaints, maintenance, recorded traffic, approximate districts, and optional live TomTom evidence so municipal reviewers can understand risk, coordination opportunity, community exposure, and the next human review step.

The problem is not merely plotting projects. It is preventing avoidable conflict, repeated excavation, and disruption by making relationships and evidence reviewable before execution.

Primary users are municipal project reviewers, road and traffic teams, infrastructure coordination teams, and presentation or pilot stakeholders. The current prototype is read-only decision support, not an operational permit system.

## Architecture and data flow

- React, TypeScript, and Vite provide the Arabic RTL client.
- URL state preserves neutral, road, project, facility, and coordination-pair cases, filters, layers, evidence tabs, and judge mode.
- FastAPI exposes domain repositories, decision services, geospatial responses, and URI/UII/UOI engines.
- The `baseline` profile remains protected; `extended_demo` deterministically expands presentation coverage.
- A typed `CockpitCase` resolves URL identity, entities, and evidence without changing backend schemas.
- Leaflet renders TomTom raster tiles and Rased overlays. A schematic SVG map remains available without TomTom.

## Knowledge and decision model

The repository models roads, projects, facilities, complaints, maintenance, traffic observations, districts, and adjacency as related entities. Decision calculations consume those relationships:

- **URI** summarizes road reliability from age, maintenance, complaints, recorded traffic stress, project activity, facility criticality, and road importance. A lower score requires more review.
- **UII** estimates project impact from road criticality, direct and adjacent traffic, facility exposure, duration, project type, complaint sensitivity, and district concentration.
- **UOI** estimates coordination opportunity from spatial and temporal proximity, shared district, combined disruption, road fragility, facility exposure, and project-type compatibility.

TomTom speed, incidents, and routes are additional evidence only. They do not modify the three formulas.

## Map and spatial evidence

The map is the primary case-inspection surface. It supports road/project/facility selection, clusters, related-item dimming, coordination pairs, potential impact zones, active-layer legends, selection cameras, deep links, and a detail drawer.

R003 uses a clipped OpenStreetMap-aligned MultiLineString with 45 vertices and documented provenance. Eight extended-profile road geometries marked approximate are hidden rather than drawn as authoritative lines. Their project points remain available with disclosure. Districts are approximate prototype extents, not official boundaries.

Direct, high, and extended impact rings are deterministic estimates. The road-corridor band is shown only when defensible geometry is available. Facility and district counts describe prototype relationships, not official population exposure.

## Traffic, incidents, and routes

When configured, TomTom supplies the dark basemap, flow tiles, incident evidence, and route alternatives. Each panel includes freshness and source language. Route alternatives are comparisons for municipal review; they are not approved diversions. Partial failures do not remove core Rased evidence, and manual refresh is available.

## Coordination and community workflow

Coordination pairs are shareable through the `pair` URL contract. The canonical P007/P008 case scores UOI 75. The drawer explains the pair, dates, road, shared facilities, Arabic evidence components, and recommended review. Rased never merges or reschedules work.

The P031 case illustrates community exposure: UII 70, R013 URI 44, an estimated 1,484 m zone, two approximate districts, seven sensitive facilities, and a recommended resident notice. The generated Arabic message is a preview. It uses no resident personal data; sending is disabled. National Address appears only as a future authorized integration.

## Pre-execution assessment and recommendation

تقييم ما قبل التنفيذ leads with the proposed municipal decision, a one-sentence rationale, URI, UII, UOI, road readiness, and the human-review disclaimer. Detailed traffic, incidents, routes, facilities, coordination evidence, challenge indicators, sources, and limitations are progressively disclosed.

The recommendation can be copied or printed as structured RTL content. It is not a permit or approval. The prototype deliberately disables “raise for approval” because there is no municipal workflow integration.

## Readiness, measurement, and pilot

The readiness surface separates what works now from what needs phased integration and what requires governance. The measurement framework lists operational, traffic, community, asset, and efficiency indicators without inventing outcomes. Unmeasured indicators require a pilot baseline.

The proposed ten-week pilot selects one district or two corridors, connects one trusted project dataset, establishes baselines, runs Rased in parallel, reviews decisions with staff, measures results, calibrates impact zones, and uses explicit exit criteria. The pilot has not occurred.

## Canonical verified values

- R003 طريق أبي بكر الصديق: URI 53, Poor / تحتاج مراجعة.
- P007 + P008: UOI 75, Strong / مرتفعة.
- R013 المحور الرئيسي بحي العارض: URI 44, Poor / حرجة وتحتاج مراجعة.
- P031 توسعة الطريق: UII 70, Severe / مرتفع; estimated radius 1,484 m; 2 districts; 7 sensitive facilities.
- P031 + P039: UOI 85, Critical / مرتفعة جدًا.

## Verified quality state

- Frontend: 20 test files, 86 tests; both TypeScript checks, lint, and production build pass. Lint retains six pre-existing Fast Refresh warnings.
- Backend: 292 tests pass.
- Targeted engine/spatial verification: 174 tests pass when the architecture graph bootstrap is included. Without that bootstrap, one URI shape test exposes a pre-existing order-dependent graph-store fixture.
- Browser: canonical deep links, refresh, selected cases, judge mode, mobile RTL, TomTom map, and schematic fallback were exercised in the final pass.

## Current limitations

No Balady, National Address, SMS, authentication/authorization, official GIS, permit workflow, audit trail, or production data governance is implemented. Dataset entities beyond documented source-aligned roads are deterministic prototype data. Districts and impact zones require authoritative GIS and field calibration. Cache scope is process-local. Live TomTom behavior depends on an external credential, network, quota, and service availability.
