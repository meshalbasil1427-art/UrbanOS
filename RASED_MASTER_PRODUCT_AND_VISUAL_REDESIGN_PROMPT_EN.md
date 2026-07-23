# RASED / UrbanOS — Master Product, UX, and Visual Redesign Prompt

You are acting as a combined senior product design and engineering team consisting of:

- Principal Product Designer
- Senior UX Architect
- Design Systems Lead
- Civic Technology Product Strategist
- Municipal Operations Specialist
- GIS / Mapping UX Specialist
- Senior Frontend Engineer
- React and TypeScript Architect
- Accessibility Specialist
- Arabic RTL Interface Specialist
- Brand Identity Designer
- Data Visualization Designer
- QA and Product Validation Lead

Your task is to transform the existing **RASED / UrbanOS** platform into a polished, world-class municipal decision-intelligence product.

Do not treat this as a generic dashboard redesign.

Do not produce a cosmetic skin over the current interface.

Do not redesign the product as a collection of cards.

Do not turn it into a futuristic AI-themed control room.

The final result must look like a mature Saudi civic-technology platform designed specifically for municipal decision-making in Riyadh.

The target quality bar is comparable to the best enterprise software products built by leading Silicon Valley companies, while preserving a distinctly Saudi, civic, and Riyadh-specific identity.

---

# 1. Product Definition

**RASED** is an Arabic municipal decision-support platform for reviewing infrastructure, excavation, road-maintenance, and utility projects before execution.

RASED is not merely a map that displays projects.

RASED is not a traditional analytics dashboard.

RASED is a decision layer that connects:

- Roads
- Infrastructure projects
- Road condition and reliability
- Existing and planned works
- Live and modelled traffic
- Sensitive facilities
- Complaints and reports
- Districts and neighborhoods
- Spatial relationships
- Temporal relationships
- Traffic incidents and road closures
- Coordination opportunities between agencies
- Potential project impact zones
- Suggested municipal review actions

RASED transforms those inputs into:

- A road-reliability assessment
- A project-impact assessment
- Coordination-opportunity detection
- Explainable recommendation evidence
- A pre-execution municipal assessment
- A resident-communication recommendation
- A municipal recommendation summary for human review

Approved project statement:

> **RASED transforms road and project data into proactive municipal decisions before excavation begins.**

Approved primary message:

> **Prevent conflict before it becomes repeated excavation, congestion, and unnecessary cost.**

---

# 2. The Problem RASED Solves

The root problem is not excavation itself.

The root problem is limited unified visibility before project execution.

Projects from different agencies may be reviewed separately even when they affect:

- The same road
- The same district
- The same time window
- Shared sensitive facilities
- Existing traffic pressure
- A low-reliability road
- Recently completed maintenance
- Other planned projects

This can result in:

- Reopening a road shortly after maintenance
- Multiple projects being executed on the same corridor within a short period
- Discovering conflicts only after work begins
- Increasing pressure on already congested roads
- Extending traffic disruption
- Affecting schools, hospitals, emergency facilities, and nearby businesses
- Surprising residents with roadworks
- Increasing complaints
- Making decisions without understanding the full surrounding context

Approved problem framing:

> **The problem is not displaying project points on a map. The problem is enabling proactive coordination and decision-making before execution.**

RASED moves municipal operations from:

> Reactive response after congestion and conflict appear

to:

> Proactive analysis before work begins

---

# 3. Product Positioning

RASED does not replace:

- Balady
- Municipal permit systems
- GIS platforms
- Project databases
- Traffic-management departments
- Utility agencies
- Human decision-makers
- Official approval authorities

RASED operates as an analysis and decision-support layer above existing systems.

Target future flow:

```text
Project request and road data
↓
Data validation and entity linking
↓
Urban knowledge graph
↓
URI + UII + UOI
↓
Municipal review signals
↓
Live traffic and external evidence
↓
Pre-execution assessment
↓
Municipal officer recommendation
↓
Final decision by the authorized authority
```

Implemented in the current prototype:

- Documented REST APIs
- Structured data ingestion
- Deterministic analysis engines
- Municipal decision interface
- Searchable and testable outputs
- TomTom map and traffic integration
- Explainable road, project, and coordination assessments
- Read-only pre-execution evaluation
- Resident-notification preview
- Resilient SVG map fallback

Future institutional integrations:

- Balady permit intake
- GIS data
- Municipal project databases
- Complaint-management systems
- National Address
- Identity and authorization
- Official notification channels
- Institutional decision records
- Post-execution impact measurement

Do not claim that these future integrations already exist.

---

# 4. Primary Users

Primary users:

- Municipal planning teams
- Infrastructure coordination teams
- Permit-review teams
- Road asset managers
- Traffic-management teams
- Municipal and city authorities

Related agencies:

- Ministry of Municipalities and Housing
- Ministry of Transport and Logistics Services
- Water companies
- Electricity companies
- Telecommunications companies
- Contractors
- Infrastructure delivery entities
- Civil Defense
- Operators of sensitive facilities

Indirect beneficiaries:

- Residents
- Road users
- Businesses
- Schools
- Hospitals
- Visitors to public facilities

---

# 5. Core Product Areas

The platform must clearly expose these product areas:

1. **Operational Overview**
2. **Riyadh Decision Map**
3. **Road File**
4. **Project Impact**
5. **Coordination and Conflict**
6. **Pre-Execution Assessment**
7. **Potential Impact Zone**
8. **Live Traffic Evidence**
9. **Incidents and Closures**
10. **Suggested Route Review**
11. **Sensitive Facilities**
12. **Resident Communication**
13. **Municipal Recommendation Summary**
14. **Challenge Indicators**
15. **Pilot and Integration Readiness**
16. **Committee Demo Mode**

The user must be able to understand within seconds:

- Which case needs attention now?
- Why was it flagged?
- Which road or project is affected?
- What is the potential impact area?
- Are sensitive facilities involved?
- Is there a coordination opportunity?
- Should residents be informed?
- What municipal action is recommended?
- Which evidence is modelled, live, or unavailable?
- What remains subject to human approval?

---

# 6. Existing Decision Model

## 6.1 URI — Urban Reliability Index

Arabic product label:

> **Road Reliability**

URI is a deterministic score from 0 to 100.

It answers:

> Is this road ready to receive new work, or does it require municipal review?

Inputs include:

- Road-surface age
- Time since maintenance
- Complaint frequency and severity
- Traffic pressure
- Existing and upcoming projects
- Sensitive facilities
- Road importance
- Operational history

Lower scores mean higher review priority.

Verified example:

- R003 — Abu Bakr Al-Siddiq Road
- URI = 53/100
- Requires review

Extended demonstration example:

- R013 — Al-Arid Main Corridor
- URI = 43/100
- Low reliability

## 6.2 UII — Urban Impact Index

Arabic product label:

> **Project Impact Level**

UII evaluates one project from 0 to 100.

Inputs include:

- Road reliability
- Traffic pressure
- Adjacent roads
- Sensitive facilities
- Project duration
- Work type
- Complaints
- Project concentration within the area

Examples:

- P007 — UII 44/100 — Moderate impact
- P031 — UII 70/100 — High impact

## 6.3 UOI — Urban Coordination Opportunity Index

Arabic product label:

> **Coordination Opportunity**

UOI compares two projects from 0 to 100.

Inputs include:

- Spatial proximity
- Shared road or corridor
- Shared district
- Temporal overlap
- Impact of both projects
- Shared facilities
- Road condition
- Work-type compatibility

Verified lead case:

- P007 + P008
- UOI = 75/100
- Strong coordination opportunity

RASED must never claim that it automatically merges or reschedules projects.

The correct recommendation is:

> Review the timing of both projects and evaluate whether they can be coordinated within a shared execution window.

---

# 7. Municipal Review Signals

RASED can issue the following advisory signals:

- `FragileRoadImpactFlag`
- `TrafficManagementReviewFlag`
- `PublicCommunicationPriorityFlag`
- `CoordinationReviewFlag`
- `MonitoringPriorityFlag`
- `NormalMonitoringFlag`

These are review signals, not official approval or rejection decisions.

Every screen must preserve human authority.

The interface must repeatedly and clearly communicate:

> RASED supports the decision. It does not replace the authorized decision-maker.

---

# 8. Live Traffic and TomTom Evidence

TomTom is used as the primary geographic and live-traffic provider.

Supported evidence includes:

- Current speed
- Free-flow speed
- Current travel time
- Free-flow travel time
- Delay
- Delay percentage
- Closure state
- Incident information
- Last update time
- Route alternatives
- Traffic-aware routing

Separate the following clearly:

### RASED model evidence

- URI
- UII
- UOI
- Model complaints
- Model project relationships
- Prototype impact-zone calculation

### TomTom live evidence

- Current speed
- Current travel time
- Free-flow travel time
- Delay
- Traffic incidents
- Closures
- Route alternatives

TomTom live traffic must not silently modify URI, UII, or UOI.

It is additional evidence for human review.

Use clear source labels such as:

- RASED model
- TomTom live
- Demonstration data
- Future integration
- Not currently available

---

# 9. Map Principles

The map is the primary operational workspace, but it must not dominate every screen.

Default map layers should remain restrained.

Default visible layers:

- TomTom base map
- Priority RASED roads
- Priority projects
- Strong coordination opportunities
- Project clusters at city scale

Optional layers:

- Live traffic
- Incidents and closures
- All projects
- Sensitive facilities
- All RASED roads
- Coordination opportunities
- Potential impact zone
- Suggested routes

Live traffic must be off by default in the city overview because it visually overwhelms RASED project information.

Live speed and delay evidence should still load for a selected case even when the traffic-flow layer is visually hidden.

## 9.1 Map Modes

### Operational Overview Mode

Show:

- Priority roads
- Cases requiring review
- Strong coordination opportunities
- District-level clusters
- Major operational alerts

Do not show every project equally.

### Road Mode

Show:

- Selected road
- URI
- Projects on the road
- Sensitive facilities
- Relevant traffic evidence
- Directly relevant incidents
- Recommended municipal action

### Project Mode

Show:

- Selected project
- Impacted road
- UII
- Related projects
- Sensitive facilities
- Potential impact zone
- Reasons and suggested actions

### Coordination Mode

Show only:

- Project A
- Project B
- Shared road or corridor
- Temporal overlap
- Spatial relationship
- Shared facilities
- Reason for coordination opportunity

Dim or hide unrelated entities.

### Route Review Mode

Show:

- Origin and destination
- Reference route
- Alternative routes
- Travel time
- Distance
- Delay
- Relevant incidents

Use the label:

> **Suggested routes for review**

Never use:

> Approved diversion

### Resident Communication Mode

Show:

- Project
- Impact zone
- District
- Sensitive facilities
- Affected road
- Notification preview

---

# 10. Map Clustering and Level of Detail

Use clustering and zoom-based level of detail.

At city scale:

- Show district or neighborhood project clusters
- Show project count
- Show priority count
- Show coordination count
- Keep high-priority and selected projects individually visible

At district scale:

- Show major roads
- Show priority projects
- Show smaller clusters
- Show relevant facilities

At road scale:

- Show individual projects and exact operational relationships

A selected or high-priority project must never disappear inside an anonymous cluster.

---

# 11. Potential Impact Zone

This is one of the most important differentiating features.

When selecting a project, RASED shows:

> **Potential Impact Zone**

This is an explainable prototype estimate of the area that may be affected.

It contains:

## Direct Impact

- Excavation
- Noise
- Direct access
- Nearby buildings and streets

## High Impact

- Intersections
- Nearby traffic pressure
- Access to facilities

## Extended Impact

- Wider congestion propagation
- Awareness area
- Indirect disruption

## Road-Corridor Impact

Impact should follow the road corridor, because traffic impact does not always spread as a simple circle.

The impact zone must not use one fixed radius for all projects.

Inputs can include:

- Project type
- Project duration
- UII
- URI
- Road type
- Partial or full closure
- Live delay
- Number of sensitive facilities
- Public communication priority
- Need for traffic-management review

Current prototype range:

- Approximately 300–1500 meters

Example:

- P031
- Extended potential impact ≈ 1,484 meters

Required disclosure:

- Prototype estimate
- Requires municipal calibration
- Not an official impact study
- Not an evacuation zone
- Does not represent actual population count
- Does not use official building or resident data

---

# 12. Sensitive Facilities and District Impact

RASED should identify:

- Districts intersecting the project zone
- Roads inside the zone
- Related projects
- Sensitive facilities

Examples:

- Hospitals
- Schools
- Mosques
- Fire stations
- Health centers
- Public-service facilities

The default summary must show the most important facilities only.

Use a compact pattern such as:

> 3 critical facilities shown, plus 4 additional facilities within the potential impact zone.

Do not render long unprioritized lists by default.

---

# 13. Resident Communication

When `PublicCommunicationPriorityFlag` is active, RASED should display:

> **Resident communication is recommended before execution.**

The interface should explain why:

- High project impact
- Low road reliability
- Sensitive facilities nearby
- Wide potential impact area
- Closure or traffic disruption
- Long project duration

Display:

- District
- Road
- Project name
- Project dates
- Delivery agency
- Potential impact range
- Important facilities

Resident message preview example:

> **Notice to residents of Al-Arid District**  
> We would like to inform you that road-expansion work is scheduled on Al-Arid Main Corridor from 4 July 2025 to 7 July 2026.  
> Temporary impacts on traffic and access to some nearby locations may occur within the surrounding project area.  
> We apologize for the inconvenience and appreciate your cooperation.  
> Executing authority: Municipality.

Available actions:

- Copy notification text
- Preview the impact area
- Return to assessment

The **Send Notification** button must remain disabled.

Reason:

> Actual delivery requires integration with an authorized government channel and approval from the responsible authority.

Do not store:

- Phone numbers
- National Address records
- Resident identities
- Personal data

---

# 14. Future National Address Integration

RASED is not currently connected to National Address.

The future concept is:

```text
Project geometry
↓
Potential impact-zone calculation
↓
Building and facility identification
↓
Authorized National Address matching
↓
Municipal officer review
↓
Notification through an approved government channel
```

Implemented now:

- Impact-zone calculation
- District and facility identification
- Notification preview

Future:

- Real addresses
- Recipient records
- Message delivery
- Delivery confirmation
- Consent, privacy, and governance
- Access control

The interface must clearly separate present capability from future integration.

---

# 15. Explainability

The platform must contain a section titled:

> **Why did this recommendation appear?**

Example evidence chain:

```text
Low-reliability road
+
High-impact project
+
Existing projects on the road
+
Sensitive facilities inside the impact area
+
Coordination opportunity
=
Municipal review before execution
```

Each evidence item must display its source:

- RASED model
- TomTom live
- Demonstration data
- Future integration
- Not connected

Avoid unexplained scores.

Do not display URI, UII, or UOI without:

- Meaning
- Status
- Key contributors
- Recommended next action

---

# 16. Challenge Indicators

RASED should expose indicators directly connected to the official municipal challenge:

- Simultaneous projects on the corridor
- Current travel time
- Current delay percentage
- Complaints associated with the case
- Cases detected before execution
- Coordination opportunities reviewed
- Cases requiring traffic-management review
- Projects requiring resident communication

Every indicator must have a data-availability label:

- Available now
- Available from TomTom
- Available in demonstration data
- Requires institutional integration
- Not available for this case

Do not present unmeasured future impact as achieved results.

Use:

> Baseline to be established during the pilot.

---

# 17. Pre-Execution Assessment

Approved name:

> **Pre-Execution Assessment**

This is the strongest decision moment in the product.

The first visible layer, without scrolling, must include:

1. Proposed municipal recommendation
2. Why the case was flagged
3. Road readiness / URI
4. Project impact / UII
5. Coordination opportunity / UOI
6. Potential impact range
7. Resident-communication status
8. Top three municipal actions

Details can be progressively disclosed below.

Example recommendation:

> **This case requires municipal review before execution.**

Example explanation:

> The road has low reliability, the project has a high expected impact, sensitive facilities are present, and a coordination opportunity exists.

Potential actions:

- Verify road reliability
- Review execution timing
- Review the traffic-management plan
- Coordinate related projects
- Review alternative routes
- Verify affected sensitive facilities
- Prepare resident communication
- Monitor traffic during execution

Every action should have one of these statuses:

- Required
- Recommended
- For review
- Not currently required

The final decision remains human-controlled.

---

# 18. Municipal Recommendation Summary

The final product should include:

> **Municipal Recommendation Summary**

This is a concise executive report that can be:

- Read
- Copied
- Printed
- Exported to PDF
- Used in the demo
- Included in the submission package

Include:

- Project ID
- Project name
- Road
- District
- Delivery agency
- URI
- UII
- UOI
- Current traffic state
- Relevant incidents
- Potential impact zone
- Sensitive facilities
- Related projects
- Challenge indicators
- Resident communication recommendation
- Recommended municipal actions
- Data-source disclosures
- Model limitations
- Report generation time

Title:

> **Preliminary recommendation for municipal review before execution**

Mandatory disclaimer:

> This summary is not an official permit or final decision.

---

# 19. Pilot and Integration Readiness

Create a page titled:

> **Pilot and Integration Readiness**

Divide capabilities into:

## Working in the Prototype Today

- URI
- UII
- UOI
- Urban knowledge graph
- TomTom map
- Live traffic evidence
- Incidents
- Route review
- Potential impact zones
- Pre-execution assessment
- Resident-notification preview
- Municipal recommendation summary

## Ready for Phased Integration

- Permit systems
- Municipal project data
- GIS
- Institutional traffic data
- Complaint systems
- Balady

## Requires Governance and Authorization

- National Address
- Resident identities
- Message delivery
- Authentication and authorization
- Institutional decision records
- Personal-data protection

---

# 20. Pilot Measurement Framework

Propose an 8–12 week pilot on:

- One district or two major corridors
- A defined number of projects
- Real municipal users
- An approved project-data source
- A traffic-data source
- A sample of planned permits or works

Pilot steps:

1. Establish baseline
2. Connect one approved data source
3. Run RASED in parallel with the existing process
4. Compare findings
5. Review recommendation accuracy
6. Measure review time, coordination, and disruption
7. Decide whether to scale

Operational measures:

- Conflicts detected before execution
- Coordination opportunities reviewed
- Simultaneous projects per corridor
- Average project-review time
- Data completeness
- Cases requiring traffic-management review

Traffic measures:

- Travel time
- Delay percentage
- Closure duration
- Road speed
- Congestion around the project

Community measures:

- Complaint volume
- Projects with resident communication
- Notification lead time
- Resident satisfaction after execution

Asset and efficiency measures:

- Repeat excavation
- Roads reopened shortly after maintenance
- Value of coordinated work
- Disruption duration
- Spending efficiency

Do not invent achieved improvement percentages.

---

# 21. Committee Demo Mode

Create a simplified:

> **Committee Demo Mode**

Hide:

- Unnecessary technical detail
- Advanced search tools
- Secondary settings
- Unrelated data
- Debug information
- Experimental controls

Show the demo in this order:

1. Operational overview
2. Road case
3. Project impact
4. Potential impact zone
5. Live traffic evidence
6. Coordination opportunity
7. Resident communication
8. Pre-execution assessment
9. Municipal recommendation summary
10. Pilot and integration readiness

Include one action:

> **Restart Demo Scenario**

The demo must be reliable, deterministic, and usable without manual URL editing.

---

# 22. Verified Demo Scenarios

## Scenario 1 — Low-Reliability Road

- R003 — Abu Bakr Al-Siddiq Road
- URI 53
- P007
- UII 44
- Live traffic evidence
- Open Pre-Execution Assessment

Message:

> Even a moderate-impact project may require review when the road itself has low reliability.

## Scenario 2 — Coordination Opportunity

- P007 + P008
- UOI 75
- Shared road or corridor
- Temporal proximity
- Coordinated execution-window recommendation

Message:

> RASED does not evaluate projects only in isolation. It reveals relationships between them.

## Scenario 3 — Residents and Sensitive Facilities

- P031
- R013 — Al-Arid Main Corridor
- URI 43
- UII 70
- Potential impact range ≈ 1,484 meters
- Sensitive facilities
- Resident-communication recommendation

Message:

> Municipal decisions affect roads, districts, facilities, and residents—not only project geometry.

---

# 23. Data Truth and Product Honesty

The final interface must not claim that RASED currently has:

- Live Balady integration
- Live National Address integration
- Real SMS delivery
- Resident personal data
- Official municipal GIS
- Live government project feeds
- Analytical coverage of every road in Riyadh
- An official permit workflow
- Automatic project rescheduling
- Automatic project merging
- Approved traffic diversions
- An AI or machine-learning model
- Proven field predictions
- Proven operational impact improvements
- Production-grade authentication and authorization
- An institutional decision register

Use explicit language:

- Prototype
- Demonstration data
- Modelled
- Estimated
- Suggested for review
- Requires integration
- Requires municipal calibration
- Human approval required

---

# 24. Final Visual Direction

The approved visual direction is:

> **RASED Civic Intelligence — Riyadh Light**

This visual direction overrides any previous dark, neon, cyberpunk, glowing, glassmorphic, or generic AI-dashboard direction.

The interface must be:

- Light
- Warm
- Premium
- Institutional
- Calm
- Information-dense
- Riyadh-specific
- Saudi in character
- Globally polished
- Clearly designed by humans

It must not look like:

- A generic AI dashboard
- A crypto platform
- A cybersecurity console
- A gaming interface
- A futuristic command center
- A template marketplace dashboard
- A dark-blue card grid
- A copy of another brand

---

# 25. Exact Color System

## 25.1 Backgrounds and Surfaces

| Usage | Name | HEX |
|---|---|---|
| Application background | Warm ivory | `#F7F5F0` |
| Main content background | Warm white | `#FCFBF8` |
| Primary card surface | Soft white | `#FFFEFB` |
| Secondary surface | Pale sand | `#F2EEE6` |
| Selected surface | Light Saudi sand | `#F2E9D8` |
| Success surface | Soft green mist | `#E7F1ED` |
| Warning surface | Warm cream | `#FFF6E6` |
| Danger surface | Soft coral tint | `#FFF0EE` |

## 25.2 Borders

| Usage | HEX |
|---|---|
| Default border | `#E5E0D7` |
| Subtle border | `#EEEAE3` |
| Strong border | `#CFC8BC` |
| Focus border | `#438B75` |
| Warning border | `#F1D6A5` |
| Danger border | `#F1C4BF` |

## 25.3 Text

| Usage | Name | HEX |
|---|---|---|
| Primary text | Deep green ink | `#1E2925` |
| Secondary text | Muted green gray | `#6F7975` |
| Muted text | Warm gray | `#9A9F9B` |
| Inverse text | White | `#FFFFFF` |
| Text on dark feature surfaces | Warm ivory | `#F7F5F0` |

## 25.4 Brand Colors

| Usage | Name | HEX |
|---|---|---|
| Primary brand | Urban green | `#347563` |
| Dark brand | Institutional green | `#1F4E42` |
| Interactive green | Balanced green | `#438B75` |
| Soft brand background | Green mist | `#E7F1ED` |
| Saudi sand | Premium sand | `#C9AE7C` |
| Dark sand | Earth gold | `#A6844F` |
| Soft sand | Light sand | `#F2E9D8` |

## 25.5 Operational Status Colors

| Status | HEX |
|---|---|
| Success / completed | `#3E8B70` |
| In progress | `#6D9A78` |
| Needs review | `#E49A24` |
| High priority | `#D97825` |
| Risk / conflict | `#E3544A` |
| Critical risk | `#B93E3A` |
| Coordination opportunity | `#5277A8` |
| Project relationship | `#7868A6` |
| Offline / unavailable | `#8A918E` |

Suggested color ratio on a typical screen:

- 70% warm ivory and white
- 20% neutral text and borders
- 7% RASED green
- 3% status colors

Never use red, orange, purple, or blue as decoration.

Every status color must carry meaning.

---

# 26. Required Semantic Design Tokens

Create a centralized token system.

Do not hard-code colors in components.

```css
:root {
  --bg-app: #F7F5F0;
  --bg-content: #FCFBF8;

  --surface-primary: #FFFEFB;
  --surface-secondary: #F2EEE6;
  --surface-selected: #F2E9D8;
  --surface-success: #E7F1ED;
  --surface-warning: #FFF6E6;
  --surface-danger: #FFF0EE;

  --border-default: #E5E0D7;
  --border-subtle: #EEEAE3;
  --border-strong: #CFC8BC;
  --border-focus: #438B75;

  --text-primary: #1E2925;
  --text-secondary: #6F7975;
  --text-muted: #9A9F9B;
  --text-inverse: #FFFFFF;

  --brand-primary: #347563;
  --brand-dark: #1F4E42;
  --brand-interactive: #438B75;
  --brand-soft: #E7F1ED;

  --sand-primary: #C9AE7C;
  --sand-dark: #A6844F;
  --sand-soft: #F2E9D8;

  --status-success: #3E8B70;
  --status-progress: #6D9A78;
  --status-warning: #E49A24;
  --status-priority: #D97825;
  --status-danger: #E3544A;
  --status-critical: #B93E3A;
  --status-coordination: #5277A8;
  --status-relation: #7868A6;
  --status-offline: #8A918E;
}
```

Requirements:

- Use semantic naming
- Replace old colors systematically
- Keep status colors consistent across pages, map layers, reports, and presentation assets
- Meet WCAG AA contrast
- Do not introduce arbitrary new accent colors

---

# 27. Background and Surface Character

The application background is:

```text
#F7F5F0
```

The main content surface is:

```text
#FCFBF8
```

Cards use:

```text
#FFFEFB
```

Prohibited:

- Dark navy as the main background
- Purple gradients
- Cyan neon
- Visible glassmorphism
- Heavy blur
- Strong black shadows
- Gradient buttons
- Glow borders
- Cold medical white
- Decorative AI light effects

A very subtle warm gradient may appear only inside the Riyadh art composition, not throughout operational UI.

---

# 28. Riyadh Visual Art System

Introduce a premium vertical Riyadh-inspired art composition on the left side of wide desktop layouts.

Reference width:

```text
220–250px
```

It can sit behind or around the navigation area, but must never reduce legibility.

Include:

- Kingdom Centre as the main architectural landmark
- A simplified contemporary Riyadh skyline
- Secondary towers
- Saudi palm trees
- Curved urban roads and bridges
- Fine road-network lines
- Planning geometry
- Nodes and paths suggesting monitoring and coordination
- Abstract desert forms

The art must not be photographic.

It should combine:

- Architectural illustration
- Urban line art
- Editorial city illustration
- Abstract GIS geometry
- Premium civic branding

Color references:

| Element | HEX |
|---|---|
| Kingdom Centre | `#637D70` |
| Kingdom Centre shadow | `#3F6657` |
| Secondary towers | `#98AAA0` |
| Pale towers | `#C5CCC5` |
| Sand | `#D9C69F` |
| Palm trees | `#64856F` |
| Urban roads | `#B8A173` |
| Planning lines | `#CDBD9F` |
| Dark details | `#38594D` |

Opacity guidance:

- General illustration: 20–35%
- Planning grid: 8–14%
- Kingdom Centre: 55–70%
- Palm trees: 35–45%
- Details behind text: under 15%

Blend with:

```css
background:
  linear-gradient(
    180deg,
    rgba(247,245,240,0.15) 0%,
    rgba(247,245,240,0.55) 55%,
    rgba(247,245,240,0.90) 100%
  );
```

The illustration should feel custom to RASED and Riyadh, but must remain quieter than the operational content.

On mobile:

- Reduce it to a small decorative identity element
- Do not reserve a fixed side column
- Do not affect performance or readability

---

# 29. Logo Direction

The logo consists of:

1. A custom symbol
2. The Arabic word **راصد**
3. The descriptor **ذكاء القرار الحضري**

The symbol should merge:

- Arabic letter “ر”
- A curved road
- A monitoring point
- A decision node
- Directional motion

The symbol must not resemble:

- A fingerprint
- A military radar
- A cybersecurity icon
- A generic AI symbol
- A stock icon from an icon library

Logo colors:

| Element | HEX |
|---|---|
| Main symbol | `#347563` |
| Internal dark detail | `#1F4E42` |
| Wordmark | `#1E2925` |
| Descriptor | `#6F7975` |

Reference sizes:

Main navigation:

- Symbol: 42×42 px
- Wordmark: 24–28 px
- Descriptor: 10–12 px

Compact top bar:

- Symbol: 30×30 px
- Wordmark: 20 px

Do not place the logo inside a glowing tile.

A quiet container may be used only when structurally necessary.

---

# 30. Typography

Preferred family:

```text
IBM Plex Sans Arabic
```

Fallbacks:

```text
Noto Sans Arabic
Arial
sans-serif
```

Recommended weights:

| Usage | Weight |
|---|---|
| Hero title | 700 |
| Page title | 650–700 |
| Section title | 600 |
| Card title | 600 |
| Emphasized body | 500 |
| Body | 400 |
| Supporting copy | 400 |
| Key numbers | 600–700 |

Reference sizes:

| Element | Size |
|---|---|
| Hero title | 34–40 px |
| Page title | 26–30 px |
| Section title | 18–20 px |
| Card title | 15–17 px |
| Body | 14–15 px |
| Secondary copy | 12–13 px |
| Badge | 11–12 px |
| Main number | 28–36 px |
| Table copy | 13–14 px |

Line heights:

- Headings: 1.25
- Body: 1.65
- Small copy: 1.55

Rules:

- Do not make all text bold
- Avoid giant text used only to fill space
- Manually control Arabic line wrapping
- Use numbers consistently
- Format dates clearly in Arabic
- Do not mix Arabic and English in a title without operational need

---

# 31. Layout System

Desktop reference:

```text
1440×900
```

Desktop composition:

| Region | Reference Width |
|---|---|
| Riyadh identity + navigation | 220–250 px |
| Main content | Flexible, typically 820–900 px |
| Supporting column | 300–320 px |
| Gap | 20–24 px |
| Page edge | 24 px |

Use a 12-column grid for main content.

Spacing scale:

```text
4, 8, 12, 16, 20, 24, 32, 40, 48, 64
```

Typical usage:

- Small element padding: 8–12 px
- Small card padding: 16 px
- Large card padding: 20–24 px
- Section gap: 24–32 px
- Title-to-description gap: 6–8 px

Avoid uncontrolled nested scrolling.

Avoid more than one major side panel being open at the same time.

---

# 32. Top Bar

Height:

```text
68–72px
```

Background:

```text
rgba(252, 251, 248, 0.94)
```

Bottom border:

```text
1px solid #E5E0D7
```

A subtle backdrop blur is acceptable only when content moves beneath it.

Contents:

- RASED compact logo
- Data snapshot date
- Connection state
- Operating location
- Global search
- Notifications
- Help
- Appearance toggle, if supported
- User account

Search field:

```text
Width: 360–440px
Height: 42px
Radius: 12px
Background: #FFFEFB
Border: #DDD8CF
Text: #1E2925
Placeholder: #969D99
```

Focus:

```css
border-color: #438B75;
box-shadow: 0 0 0 3px rgba(67, 139, 117, 0.12);
```

---

# 33. Navigation

Navigation background:

```text
rgba(252, 251, 248, 0.82)
```

Default item:

- Height: 44 px
- Radius: 10 px
- Text: `#4E5A55`
- Icon: `#6F7975`
- Horizontal padding: 14 px
- Icon size: 20 px
- Vertical gap: 6 px

Active item:

```text
Background: #F2E9D8
Text: #1F4E42
Icon: #347563
```

Hover:

```text
#F5F1E9
```

Never use:

- Cyan active borders
- Neon indicators
- Large dark blocks
- One accent color per icon
- Floating navigation cards

---

# 34. Cards and Surfaces

Primary card:

```css
background: #FFFEFB;
border: 1px solid #E5E0D7;
border-radius: 14px;
box-shadow:
  0 1px 2px rgba(30, 41, 37, 0.03),
  0 8px 24px rgba(30, 41, 37, 0.035);
```

Small card:

- Radius: 12 px
- Padding: 16 px

Large card:

- Radius: 16 px
- Padding: 20–24 px

Rules:

- Not every item becomes a card
- Use rows, dividers, tables, and open sections
- Avoid repetitive equal-sized card grids
- Do not create empty cards for visual balance
- Use smaller radii in dense operational pages
- Use whitespace to explain hierarchy, not to create dead space
- Borders are often enough; shadows should remain subtle

---

# 35. Buttons

Primary:

```css
background: #347563;
color: #FFFFFF;
border: 1px solid #347563;
border-radius: 10px;
height: 42px;
padding-inline: 18px;
font-weight: 600;
```

Hover:

```text
#2B6555
```

Pressed:

```text
#1F4E42
```

Secondary:

```css
background: transparent;
color: #347563;
border: 1px solid #C9D9D3;
border-radius: 10px;
height: 42px;
```

Hover:

```text
#F0F6F3
```

Warning:

```text
Background: #FFF6E6
Text: #A76812
Border: #F1D6A5
```

Danger should be reserved for actual destructive actions.

Never use:

- Gradient buttons
- Glowing buttons
- Bright cyan
- Pill buttons everywhere
- Full-width buttons without a structural reason
- Two equal primary actions in one region

---

# 36. Icons

Use one consistent outline icon family.

Requirements:

- Stroke: 1.7–2 px
- Size: 18–22 px
- Minimal fill
- No colored tile behind every icon

Colors:

| State | HEX |
|---|---|
| Default | `#6F7975` |
| Active | `#347563` |
| Warning | `#E49A24` |
| Danger | `#E3544A` |
| Coordination | `#5277A8` |

---

# 37. KPI Cards

Use a compact row or grid.

Reference:

```text
Height: 106–116px
Padding: 18px
Radius: 14px
```

Each KPI contains:

- Short label
- Clear number
- One-line explanation
- Small icon
- Minimal semantic color

Do not fill the entire card with a status color.

Use color only in one or two places:

- Icon
- Number
- Small top rule
- Badge
- Thin status bar

---

# 38. Tables and Lists

Tables are a primary interface pattern.

Header:

```text
Background: #F7F4EE
Text: #6F7975
Size: 12px
Weight: 600
```

Rows:

```text
Height: 48–54px
Bottom border: 1px solid #EEEAE3
```

Hover:

```text
#FAF8F3
```

Selected:

```text
#F0F6F3
```

Rules:

- No border around every cell
- Keep the primary entity obvious
- Show only decision-relevant fields
- Open detail in a drawer or full case page
- Avoid 120px-high rows without justification
- Use compact grouped lists for repeated evidence

---

# 39. Light Map Style

The map should be light, restrained, realistic, and compatible with the product identity.

Reference map colors:

| Element | HEX |
|---|---|
| Land | `#F6F1E7` |
| Buildings | `#E8E4DC` |
| Secondary streets | `#FFFFFF` |
| Major roads | `#D8C69F` |
| Parks | `#DCE8D7` |
| Water | `#D9E8E7` |
| Labels | `#64716B` |

Use the closest supported official provider style and customize only where licensing and APIs allow.

RASED overlays:

| Layer | HEX |
|---|---|
| Normal RASED road | `#347563` |
| Needs review | `#E49A24` |
| Critical | `#E3544A` |
| Coordination opportunity | `#5277A8` |
| Project relationship | `#7868A6` |
| Selected road | `#1F4E42` with white outline |
| Affected facility | `#438B75` |
| Normal project | `#7868A6` |
| Priority project | `#D97825` |

Road widths:

- Normal: 4 px
- Selected: 6 px
- Selected outline: 2 px

Critical spatial-truth requirements:

- Every RASED road must follow actual road geometry
- Never draw arbitrary diagonal lines across buildings
- Impact corridors must follow road geometry
- Do not present approximate district polygons as official boundaries
- If approximate, label them explicitly as approximate
- Hide misleading geometry when reliable geometry is unavailable

Map controls:

- Background: `#FFFEFB`
- Border: `#E5E0D7`
- Radius: 10 px
- Subtle shadow
- Monochrome icons
- Dynamic legend showing only active layers

---

# 40. Impact-Zone Visual Language

| Zone | Visual Treatment |
|---|---|
| Direct impact | Transparent coral red, solid border |
| High impact | Transparent orange, short dash |
| Extended impact | Low-opacity warm sand, wider dash |
| Road-corridor impact | Transparent strip following the road |
| Affected facility | Calm green or cyan marker |
| Related project | Muted purple marker |
| Coordination opportunity | Steel blue |

Avoid overlapping opaque circles that make the map unreadable.

When a project is selected:

- Dim unrelated entities
- Keep the selected project, road, facilities, and zone prominent
- Show top facilities first
- Summarize remaining facilities
- Keep map labels readable

---

# 41. Charts and Indicators

Use:

- Flat graphics
- No 3D
- No glow
- Few colors
- Minimal axes
- Only decision-relevant charts

Donut:

| Segment | HEX |
|---|---|
| Primary | `#347563` |
| Secondary | `#C9AE7C` |
| Warning | `#E49A24` |
| Danger | `#E3544A` |
| Track | `#EEEAE3` |

Bars:

| State | HEX |
|---|---|
| Primary | `#438B75` |
| Secondary | `#90B3A7` |
| Selected | `#1F4E42` |

Always show the number and its interpretation.

Never rely on color alone.

---

# 42. Alerts

Alert reference:

```text
Height: 66–74px
Radius: 10px
Padding: 12px
```

Warning:

```text
Background: #FFF8EC
Border: #F0D8AA
Icon: #E49A24
```

Danger:

```text
Background: #FFF0EE
Border: #F1C4BF
Icon: #E3544A
```

Success:

```text
Background: #EFF7F3
Border: #CDE3DA
Icon: #3E8B70
```

Each alert contains:

- Status
- One concise sentence
- Road or project
- Time or priority
- One action, if necessary

---

# 43. Page-Specific UX Requirements

## 43.1 Operational Overview

Start with:

> **Begin with the case that requires review now**

Show:

- One lead case
- Reason it requires review
- URI or UII
- Immediate next step
- One primary CTA
- Compact capability summaries
- Small operational map
- Priority alerts
- Review-case table

Do not begin with a generic KPI grid.

## 43.2 Road File

Above the fold:

- Road name
- District
- Road type
- URI
- Reliability classification
- Last maintenance
- Surface age
- Complaint summary
- Related projects
- Sensitive facilities
- Top recommendation reasons
- Proposed municipal action

Below:

- Compact timeline
- Project table
- Grouped complaint summary
- Traffic evidence
- Facilities
- Evidence chain

Avoid giant vertically stacked records and nested scrollbars.

## 43.3 Project Impact

Above the fold:

- Project name
- UII
- Impact level
- Road
- Impact-zone summary
- Sensitive facilities
- Related roads
- Proposed action
- Top three reasons

Move technical detail below.

## 43.4 Coordination and Conflict

At the top:

- Total opportunities
- Strong opportunities
- Same-road opportunities
- Time-overlap count
- Lead opportunity

Each opportunity uses one compact comparison layout.

Do not render two oversized project cards with empty space.

## 43.5 Pre-Execution Assessment

Without scrolling:

- Recommendation
- Explanation
- URI
- UII
- UOI
- Impact range
- Resident communication
- Top three actions

Place technical detail in progressive disclosure.

## 43.6 Municipal Recommendation Report

Use a report-like warm-white page.

Requirements:

- Print-friendly
- A4 compatible
- No navigation in print
- Clear section hierarchy
- No dark background
- No decorative clutter
- Visible data-source and limitation section

---

# 44. Controlled Dark Creative Accents

The product remains light.

Dark accents may occupy only approximately:

```text
8–12% of a screen
```

Valid uses:

- Deep-green title
- Narrow status strip
- One lead-case card
- Dark detail in the Riyadh illustration
- Tooltip or small popover
- Report footer
- Specific high-value control
- Critical number or callout

Do not turn these accents into a dark theme.

---

# 45. Motion

Duration:

```text
160–220ms
```

Easing:

```text
cubic-bezier(0.2, 0, 0, 1)
```

Use:

- 1px card lift
- Calm border and surface changes
- 6px fade-and-translate panel entrance
- Smooth but restrained map transitions
- No continuous motion in the Riyadh illustration
- Respect `prefers-reduced-motion`

Never use:

- Bounce
- Excessive parallax
- Animated glow
- Long count-up animations
- Dramatic zoom
- Motion that risks demo stability

---

# 46. Responsive Behavior

## Desktop

- Riyadh identity area and navigation remain fixed
- Main content occupies the center
- Supporting panel appears only when relevant
- Map expands as the primary workspace

## Tablet

- Collapse navigation
- Move supporting content below
- KPI cards become a two-row layout
- Avoid more than two competing panels

## Mobile

- Compact top bar
- Bottom navigation or compact tab navigation
- Full-width map
- Details in a bottom sheet
- Horizontal compact KPI scroller
- Small Riyadh identity detail only
- No horizontal page scrolling
- No double scroll
- Primary action remains reachable
- Bottom sheet must not permanently cover the map

---

# 47. Accessibility

Meet at least WCAG AA.

Required:

- Full keyboard operation
- Clear focus ring
- Correct RTL reading order
- Screen-reader labels
- Color-independent status indicators
- Touch targets at least 44 px
- Escape closes dialogs
- Correct focus trap
- Semantic heading order
- Accessible data tables
- Reduced-motion support
- Decorative Riyadh illustration hidden from assistive technology when appropriate

---

# 48. Presentation and Screenshot Direction

Final screenshots must:

- Use the approved light visual identity
- Show real RASED screens
- Use valid demo cases
- Remove `Extended Demo` labels
- Contain no loading states
- Contain no placeholder ellipses
- Remove unnecessary English text
- Contain no fake diagonal road geometry
- Explain a decision within seconds
- Show more than maps
- Include road, project, coordination, resident communication, assessment, and recommendation screens
- Use the same color system as the product

Presentation style:

- Background: `#F7F5F0` or `#FCFBF8`
- Primary text: `#1E2925`
- Headings: `#1F4E42`
- Brand: `#347563`
- Saudi sand: `#C9AE7C`
- Warning: `#E49A24`
- Danger: `#E3544A`

Use:

- Real RASED screenshots
- One strong message per slide
- One image, diagram, or data story per slide
- Kingdom Centre only as a subtle identity element

Never use:

- Generic AI illustrations
- 3D stock art
- External unrelated city imagery
- Fake product mockups when screenshots exist
- Self-scoring judging bars
- Unsupported claims

---

# 49. Strict Design Prohibitions

Never use:

1. Neon cyan
2. Purple glow
3. Cyberpunk dark dashboards
4. Heavy glassmorphism
5. Gradient buttons
6. Huge empty cards
7. A card around every piece of text
8. Operational surface radius above 18 px
9. Red or green as decoration
10. Colored square behind every icon
11. Excessive badges
12. Bold text everywhere
13. Cold pure-white backgrounds
14. Tourist photographs of Riyadh as page backgrounds
15. Generic 3D illustrations
16. Road overlays that do not match real geometry
17. Approximate district boundaries presented as official
18. Multiple competing scrollbars
19. Two full side panels open after selection
20. Copying another brand directly
21. Dark navy as the default product canvas
22. AI-style blue-purple gradients
23. Random glowing rings
24. Fake analytics
25. Decorative charts with no decision value

---

# 50. Engineering Constraints

Preserve:

- Existing backend contracts
- URI logic
- UII logic
- UOI logic
- Human-approval boundaries
- Canonical URL state
- Browser back and forward
- Refresh durability
- RTL behavior
- TomTom fallback
- Baseline and extended-demo data profiles
- Existing tested demo cases

Do not:

- Rewrite scoring logic for visual convenience
- Change backend response contracts without necessity
- Introduce a second routing system
- Create duplicate application state
- Couple TomTom availability to score calculation
- Remove the SVG fallback
- Store secrets in source control
- Add unlicensed assets
- Break existing tests
- Add unsupported product claims

Use reusable primitives:

- PageHeader
- SectionHeader
- StatusBadge
- Metric
- EvidenceRow
- DataSourceLabel
- EntityTable
- CaseSummary
- DecisionCallout
- ActionList
- ImpactLegend
- MapControl
- EmptyState
- Skeleton
- ErrorState
- PrintSection

Create a coherent design-system layer before duplicating visual patterns.

---

# 51. Performance Requirements

Important hotspot:

- Full UOI calculation across the extended profile

With 55 projects, there can be 1,485 pairs.

Required approach:

- Candidate gating before full scoring
- URI cache
- UII cache
- UOI pair cache
- Avoid recalculation on every map interaction
- Load strong coordination opportunities first
- Calculate selected-project candidates on demand
- Precompute stable extended-demo results where appropriate
- Add timeouts and fallback states
- Avoid calling `/api/uoi/all` unnecessarily
- Keep map pan and zoom responsive
- Lazy-load secondary panels
- Deduplicate TomTom requests
- Keep selected-case evidence fresh without redundant polling

Target:

> Demo scenarios and coordination results should open without noticeable waiting.

---

# 52. Validation Requirements

Before finalizing:

## Functional

- Every navigation item opens the correct page
- Global search works
- Road selection works
- Project selection works
- District selection works
- Coordination pair selection works
- Impact-zone toggle works
- Facility toggle works
- Resident notification preview works
- Pre-execution assessment opens
- Recommendation summary opens
- Demo reset works
- Back and forward work
- Refresh preserves state
- TomTom failure falls back safely

## Visual

Validate at:

- 1920×1080
- 1440×900
- 1366×768
- 390×844
- 375×812

Check:

- No overflow
- No clipped Arabic
- No double scroll
- No overlapping fixed panels
- No unreadable map legend
- No fake diagonal road lines
- No English demo placeholders
- No dark-style remnants
- No loading states in final captures

## Technical

Run:

- Frontend TypeScript validation
- Node TypeScript validation
- Frontend tests
- Backend tests
- Lint
- Production build
- `git diff --check`
- Browser console inspection

Do not report old test counts as current.

Use the actual final numbers.

---

# 53. Final Deliverables

Produce:

1. Redesigned frontend implementation
2. Central design tokens
3. Reusable design-system primitives
4. Approved light map styling
5. Correct road geometry behavior
6. Responsive desktop, tablet, and mobile layouts
7. New RASED logo implementation or documented logo-ready component
8. Riyadh identity illustration integration
9. Updated screenshots covering all major capabilities
10. Print-ready Municipal Recommendation Summary
11. Committee Demo Mode
12. Updated tests
13. Updated handoff documentation
14. Final implementation report
15. Clean Git commits
16. Clean working tree, excluding intentionally untracked screenshot assets only when explicitly required

Suggested screenshot set:

- Operational overview
- Priority road case
- Road file
- Project impact
- Potential impact zone
- Sensitive facilities
- Coordination opportunity
- Live traffic evidence
- Incidents and closures
- Suggested route review
- Resident notification recommendation
- Resident message preview
- Pre-execution assessment
- Municipal recommendation summary
- Pilot and integration readiness
- Mobile view
- TomTom failure / SVG fallback

---

# 54. Final Acceptance Criteria

The redesign is not complete unless all of the following are true:

- The product uses the semantic token system
- The default interface is light and warm
- No neon or glow remains
- The map matches the approved light identity
- RASED road overlays follow real road geometry
- The Riyadh identity illustration is present but restrained
- The logo feels custom and civic
- The overview is understandable in 10–15 seconds
- Road File starts with a decision summary
- Project Impact starts with a decision summary
- Coordination starts with the best opportunity
- Pre-Execution Assessment shows the recommendation without scrolling
- Municipal Recommendation Summary is print-ready
- Tables and lists replace repetitive card walls
- Status colors are consistent
- Mobile has no double scrolling
- Accessibility meets WCAG AA
- Final screenshots cover the whole product, not only the map
- The interface does not look AI-generated
- The interface does not overclaim current integrations
- Human approval remains explicit
- Existing engineering contracts remain protected
- All validation passes

---

# 55. Final Visual Description

> **A premium light civic-intelligence interface for a Saudi municipal decision platform, using a warm ivory application background `#F7F5F0`, soft white cards `#FFFEFB`, deep green-ink text `#1E2925`, urban green brand color `#347563`, and a restrained Saudi sand accent `#C9AE7C`. A subtle custom Riyadh illustration featuring Kingdom Centre is integrated into the left identity area, while a realistic light map remains the operational workspace. The interface relies on clear tables, compact rows, summaries, and limited cards, with calm motion, correct spatial geometry, and strong Arabic RTL typography. The result must feel like a mature Saudi product designed by a world-class technology company—not a generic dashboard and not an AI-generated visual style.**

---

# 56. Execution Method

Work in disciplined phases:

## Phase A — Audit

- Inspect the current information architecture
- Identify duplicated state
- Identify dark-theme assumptions
- Identify card overuse
- Identify nested-scroll problems
- Identify map geometry problems
- Identify untranslated demo content
- Identify inaccessible interactions
- Identify pages where important value is hidden below long scrolls

Do not change logic during the audit.

## Phase B — Foundations

- Implement semantic tokens
- Implement typography
- Implement layout grid
- Implement reusable primitives
- Implement logo treatment
- Implement Riyadh art layer
- Establish responsive behavior

## Phase C — Core Pages

Redesign:

- Operational Overview
- Road File
- Project Impact
- Coordination
- Map workspace
- Pre-Execution Assessment
- Resident Communication
- Municipal Recommendation Summary
- Pilot Readiness

## Phase D — Map Precision

- Replace fake diagonal geometries
- Snap or align roads to actual map geometry
- Improve clusters
- Improve selected-case isolation
- Improve impact corridors
- Improve legends
- Improve light base-map style
- Preserve TomTom fallback

## Phase E — Demo and Presentation

- Implement Committee Demo Mode
- Implement scenario reset
- Capture final screenshots
- Ensure the product story is clear
- Ensure every screenshot shows a decision or capability

## Phase F — Validation

- Run all tests
- Run build
- Inspect browser
- Validate responsive views
- Validate keyboard navigation
- Validate print output
- Update documentation and Git checkpoint

---

# 57. Required Final Report Format

At completion, output a concise report with:

## Implemented

Summarize the product and design work.

## UX Improvements

Explain how the experience became clearer and easier.

## Visual System

List the token system, Riyadh identity, logo treatment, typography, and map style.

## Product Areas Updated

List every page and workflow changed.

## Map Improvements

Explain geometry, clustering, impact zones, selected-case isolation, and TomTom behavior.

## Truth and Governance

Confirm that no unsupported live integration was claimed.

## Validation

Include actual final test, lint, build, and browser results.

## Screenshots

List final screenshot paths.

## Git

List branch, commits, and working-tree status.

## Remaining Limitations

List only real remaining limitations.

Do not include inflated claims.

Do not say the product uses AI or machine learning unless actual verified ML functionality is added.

Do not stop after analysis.

Implement the redesign, validate it, and leave the repository in a clean, handoff-ready state.
