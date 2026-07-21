# Stage 1 and Stage 2 acceptance matrix

Legend: **Automated now** is protected by the Vitest suite through Stage 2. **Manual now** requires a human check against the current product without creating screenshot assets. **Deferred** belongs to the controlled redesign or browser-level validation in a later stage.

| Dimension or state | Automated now | Manual now | Deferred |
| --- | --- | --- | --- |
| 1920 px desktop | Semantic shell, selection, and panel behavior | Confirm current layout remains usable at 1920 px | Visual cockpit composition and regression imagery |
| 1366 px desktop/laptop | Same behavior contracts without pixel coupling | Confirm current layout and drawer fit at 1366 px | Final density and hierarchy tuning |
| 1024 px compact desktop/tablet landscape | State and keyboard behavior | Confirm current responsive shell, map fallback, and panels at 1024 px | Controlled compact-cockpit layout |
| 390 x 844 mobile | State transitions and modal behavior | Confirm current scrolling, close controls, and no blocked content | Final mobile decision journey and map/list composition |
| Arabic RTL | `lang="ar"`, `dir="rtl"`, Arabic shell/entity labels, no raw ID as primary title | Review truncation and Arabic copy in a real browser | Full Arabic content/design audit after restructuring |
| Keyboard | Conventional buttons, modal focus contracts, drawer close/Escape, and bounded synchronized road/project/facility list with keyboard activation | Verify complete tab order against the rendered map shell | Comprehensive focus management for the redesigned cockpit |
| Reduced motion | Reduced-motion CSS override retained | Verify with OS/browser preference | Motion design review for new cockpit transitions |
| Missing Maps configuration | Deterministic fallback renders without shell failure | Optional browser confirmation | Provider-independent map abstraction, if approved |
| Partial API failure | Layer-level availability; geographic success with analytical failure; URI success with UII/UOI failure | Review wording in current status indicator | Per-layer visual diagnostics and retry design |
| No selected case | `/` canonical replacement, `/cockpit` neutral state, clear transition, and preserved view state | Confirm current map prompt | Future neutral cockpit information architecture |
| Road selected | Direct/refresh road link, URL updates from semantic selection, Arabic evidence, no-op navigation, Back/Forward | Confirm current map geometry uses the same callback with Google Maps configured | Redesigned road case surface |
| Project selected | Direct/refresh project link, preserved target under filtering/partial failure, Back/Forward | Confirm current marker click path | Redesigned project case surface |
| Facility selected | Direct/refresh facility link and keyboard selection through the synchronized list | Confirm current facility marker click path | Redesigned facility case surface |
| Coordination pair target | Pair precedence, direct/refresh resolution, exact UOI evidence, unavailable and transitional states | Review read-only transitional wording | Final pair comparison workspace |

## Stage 2 automated routing coverage

- Legacy root and neutral canonical cockpit.
- Road, project, facility, and coordination-pair deep links.
- Unknown valid IDs, malformed entities/pairs, and pair-over-entity precedence.
- Selection, clear, no-op history suppression, Back, and Forward.
- Filter/layer query preservation and partial analytical failure.
- Pure `CockpitCase` loading, ready, partial, unavailable, and error resolution.
- Bounded deterministic entity results and native keyboard activation.
- Arabic-first `lang="ar"` and `dir="rtl"` shell behavior.

## Stage 2 exit boundary

Stage 2 adds durable routing and a functional accessibility seam only. It does
not approve visual redesign, map restyling, screenshot generation,
proposed-project intake, scenario simulation, human approval workflow, or
backend scoring/API changes. The current Decision Drawer remains a non-modal
complementary region; modal focus entry and restoration remain protected for
the welcome layer and Before You Dig.
