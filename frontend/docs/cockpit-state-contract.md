# Cockpit URL and case-state contract

Status: Implemented in Stage 2. The Stage 1 parser, serializer, and view
model now drive the running application through a focused browser History API
adapter.

## Canonical route

The decision cockpit has one canonical path: `/cockpit`. A link may address either one entity or one coordination pair:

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

The legacy `/` path resolves to `/cockpit` with `replaceState`. Valid query
state is parsed and retained during that replacement. Malformed or unknown
state is removed by the serializer, so root migration cannot create a redirect
loop.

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

## Implemented navigation rules

The URL is the authority for shareable selection, filter, layer, and supported
evidence-tab state. `MapSelection` is derived from the parsed URL only; there is
no controlled/local shadow selection.

- Selecting a road, project, facility, or coordination pair pushes one history
  entry.
- Clearing a case pushes a neutral entry, retains filters and layers, and
  resets the evidence tab to `summary`.
- Selecting the already-current case is a no-op and does not push.
- Filter, layer, district, search, and methodology-tab changes replace the
  current entry. These controls describe the current view and should not create
  one Back step per keystroke or toggle.
- Root migration and malformed URL normalization replace the current entry.
- Back and Forward only consume `popstate`; they never trigger a write-back
  effect. The resulting URL is reparsed and resolved against current API data.
- Camera and scroll state remain eligible for `history.state`, but Stage 2 does
  not serialize or restore map camera coordinates.

Vercel rewrites direct frontend paths to `index.html`, making `/cockpit` links
refresh-safe in the documented production host.

## Resolution lifecycle

`CockpitCase` resolution is separate from URL parsing:

1. A syntactically valid target is `loading` while geography is pending.
2. Once geography is available, identity is resolved without fallback.
3. Missing IDs become `unavailable`; they are not changed to a different road,
   project, or facility.
4. Resolved identity with loading or failed analytical evidence is `partial`.
   The requested URL remains intact.
5. Complete supported evidence is `ready`. A geography failure before identity
   resolution is `error`.
6. Malformed targets never enter semantic resolution: parsing yields the
   neutral case and canonical replacement removes the malformed parameter.

Filter tokens are applied only when they exist in the loaded product
vocabulary. Unknown semantic values may remain shareable but do not silently
filter the current dataset.

## Coordination-pair transition

A valid pair URL resolves both project identities and then looks up the exact
pair in the existing UOI response. The temporary read-only drawer states
explicitly that projects are not merged, rescheduled, or approved. If both
projects exist but no pair score is returned, the case remains a valid partial
coordination case with unavailable evidence. If either project ID is unknown,
the pair is unavailable.

## Keyboard selection

The existing map control rail contains a bounded semantic list for roads,
projects, and facilities. Results use native buttons, are deterministically
sorted and capped per entity kind, and invoke the same canonical selection
callbacks as map geometry.

## Deferred gaps

- Only the existing methodology disclosure is mapped to evidence-tab UI.
  `evidence`, `relationships`, and `history` remain preserved URL contract
  values for a later cockpit surface.
- Districts remain a URL-backed filter because the backend has no durable
  district ID.
- The final coordination workspace, priority queue, and Decision Cockpit shell
  remain deferred.
- Stage 2 does not capture camera or panel-scroll history context.
