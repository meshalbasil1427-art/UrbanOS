# Stage 1 acceptance matrix

Legend: **Automated now** is protected by the Vitest suite. **Manual now** requires a human check against the current product without creating screenshot assets. **Deferred** belongs to the controlled redesign or browser-level validation in a later stage.

| Dimension or state | Automated now | Manual now | Deferred |
| --- | --- | --- | --- |
| 1920 px desktop | Semantic shell, selection, and panel behavior | Confirm current layout remains usable at 1920 px | Visual cockpit composition and regression imagery |
| 1366 px desktop/laptop | Same behavior contracts without pixel coupling | Confirm current layout and drawer fit at 1366 px | Final density and hierarchy tuning |
| 1024 px compact desktop/tablet landscape | State and keyboard behavior | Confirm current responsive shell, map fallback, and panels at 1024 px | Controlled compact-cockpit layout |
| 390 x 844 mobile | State transitions and modal behavior | Confirm current scrolling, close controls, and no blocked content | Final mobile decision journey and map/list composition |
| Arabic RTL | `lang="ar"`, `dir="rtl"`, Arabic shell/entity labels, no raw ID as primary title | Review truncation and Arabic copy in a real browser | Full Arabic content/design audit after restructuring |
| Keyboard | Conventional buttons, welcome and Before You Dig focus entry/return, Escape close; drawer close/Escape | Verify complete tab order against the rendered map shell | Synchronized keyboard-accessible list for native Google roads/polygons; comprehensive focus management |
| Reduced motion | Reduced-motion CSS override retained | Verify with OS/browser preference | Motion design review for new cockpit transitions |
| Missing Maps configuration | Deterministic fallback renders without shell failure | Optional browser confirmation | Provider-independent map abstraction, if approved |
| Partial API failure | Layer-level availability; geographic success with analytical failure; URI success with UII/UOI failure | Review wording in current status indicator | Per-layer visual diagnostics and retry design |
| No selected case | Neutral selection state and URL contract | Confirm current map prompt | Future neutral cockpit information architecture |
| Road selected | Road evidence, Arabic title, score-unavailable safety, clear transition | Confirm current map click path with Google Maps configured | Redesigned road case surface and synchronized list |
| Project selected | Project evidence, filter-driven clear transition, URL format | Confirm current marker click path | Redesigned project case surface and deep-link wiring |
| Coordination pair target | Parser/serializer precedence and typed `CockpitCase` | None in current UI because pair targeting is not wired | Pair comparison surface and router integration |

## Stage 1 exit boundary

Stage 1 does not approve visual redesign, map restyling, screenshot generation, proposed-project intake, scenario simulation, human approval workflow, or backend scoring/API changes. The current Decision Drawer remains a non-modal complementary region: it intentionally does not steal or restore focus, while its visible close button and Escape behavior are protected. Modal focus entry and restoration are protected for the welcome layer and Before You Dig.
