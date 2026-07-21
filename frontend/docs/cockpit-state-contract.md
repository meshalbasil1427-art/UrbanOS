# Cockpit URL and case-state contract

Status: Stage 1 contract. The parser, serializer, and view model are defined and tested, but are not wired into the current navigation. Router adoption is intentionally deferred.

## Canonical route

The future decision cockpit has one canonical path: `/cockpit`. A link may address either one entity or one coordination pair:

- `/cockpit`
- `/cockpit?entity=road:R001`
- `/cockpit?entity=project:P010`
- `/cockpit?entity=facility:F001`
- `/cockpit?pair=P001,P002`

Entity kinds and identifiers are strict. Road identifiers match `R` plus at least three digits, projects match `P` plus at least three digits, and facilities match `F` plus at least three digits. Kinds are normalized to lowercase and identifiers to uppercase. District selection remains representable in `CockpitCase`, but is not a canonical URL entity until a durable district identifier exists.

A pair contains exactly two distinct project identifiers. Pair order has no meaning; serialization sorts the identifiers for a stable shareable link. When a valid pair and a valid entity are both present, the pair wins and the parser records that the entity was ignored. When a pair is malformed but the entity is valid, the entity remains usable.

Malformed values, unknown parameters, unsupported paths, layers, or tabs never throw. The parser returns safe defaults plus typed issue strings. Unsupported target state becomes neutral. The serializer drops issue metadata, revalidates manually constructed targets and filters, and emits only canonical state that the parser can accept.

## Shareable query state

The URL contains state that another authorized user should be able to open and understand:

| Concern | Query key | Encoding |
| --- | --- | --- |
| Entity | `entity` | `road:R001`, `project:P010`, or `facility:F001` |
| Coordination pair | `pair` | Two comma-separated project IDs |
| Enabled layers | `layers` | Ordered subset of `roads,projects,facilities,districts`; an explicit empty value means all off |
| Project status | `status` | One token, maximum 64 characters |
| Project type | `type` | One token, maximum 64 characters |
| Agency | `agency` | One token, maximum 64 characters |
| UII band | `uii` | One token, maximum 64 characters |
| District | `district` | Trimmed text, maximum 120 characters |
| Search | `q` | Trimmed text, maximum 120 characters |
| Evidence tab | `tab` | `summary`, `evidence`, `relationships`, `history`, or `methodology` |

`summary` and default layers are omitted when serialized. Multiple filters are conjunctive by contract. The contract does not yet interpret backend enums; Stage 2 must validate URL filter values against the actual loaded filter vocabulary before applying them.

## Non-shareable state

Browser history state may hold map camera position and panel scroll position. These values aid Back/Forward continuity but do not define the selected municipal case and therefore are not serialized into shared links.

Local storage may hold durable personal preferences only: rail expansion, comfortable/compact density, and welcome dismissal. It must not hold the active entity, pair, evidence tab, filters, recommendation, or model results as authoritative state.

The legacy `/` path parses as a neutral cockpit entry for migration safety. It is not the future canonical share URL. Stage 2 may redirect `/` to `/cockpit` after router integration; existing in-app entry behavior remains unchanged in Stage 1.

## Normalized `CockpitCase`

`CockpitCase` is a frontend-only discriminated union. Top-level statuses are `neutral`, `loading`, `ready`, `partial`, `unavailable`, and `error`. Resolved cases are separate road, project, facility, district, and coordination variants rather than one optional-field object.

Every resolved case separates:

- identity and primary Arabic presentation;
- selection source (`map`, `search`, `queue`, or `url`);
- geographic context and related road identifiers;
- index evidence (`URI`, `UII`, or `UOI`) with its own availability;
- decision flags with independent availability;
- provenance and geometry-accuracy notes;
- aggregate geography, evidence, and decision availability;
- the prototype model reference date and explicit non-live status;
- prototype limitations.

Road cases may contain URI evidence. Project cases may contain UII plus linked-road URI evidence. Coordination cases may contain UOI evidence. Facilities and districts deliberately have no invented score. This model does not change, merge, or replace any backend response schema.

## Stage 2 integration rules

The URL is the authority for shareable selection and filter state after the router is introduced. The current map workspace already consumes selection as controlled state and must not add a second local selection source. Map/search/list actions should push a canonical URL; evidence-tab changes may replace or push according to the final navigation design. Back/Forward must reconstruct a case through the parser and current API data, never from stale cached scores. Unavailable or unauthorized entities must resolve to an explicit unavailable/error case without redirect loops.

Native map objects are not assumed to be keyboard accessible. Stage 2 must introduce a synchronized semantic list or result surface that selects the same URL-addressable case as the map.
