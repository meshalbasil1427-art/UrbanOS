# Rased / UrbanOS — Final Demo Cases

Verified on 23 July 2026 against the running `extended_demo` profile. Scores below are direct API results. Arabic labels are presentation labels; stable IDs and backend contracts are unchanged.

## 1. Road review — R003

- Road: `R003` — طريق أبي بكر الصديق
- District: حي الصحافة
- URI: **53/100 — Poor (تحتاج مراجعة)**
- Related projects: `P007` تحسين تقاطعات; `P008` إصلاح خط رئيسي; `P009` ترقية الإنارة
- Related facilities: مسجد الصحافة; مدرسة الصحافة الدولية
- Municipal review: review the timing of existing projects and the traffic-management plan before approving new work.
- Deep link: `/cockpit?entity=road:R003`
- Profile: `extended_demo`
- Evidence: Rased URI engine; project, facility, complaint, maintenance, and recorded-traffic prototype data. The displayed road has 45 source-aligned OpenStreetMap vertices across six segments; it is not official municipal GIS.

## 2. Coordination review — P007 + P008

- Projects: `P007` تحسين تقاطعات (البلدية) and `P008` إصلاح خط رئيسي (شركة المياه الوطنية)
- Road: `R003` — طريق أبي بكر الصديق
- Planned dates: `P007` 15 January–15 April 2025; `P008` 1 February–15 March 2025
- UOI: **75/100 — Strong (مرتفعة)**
- Evidence components: spatial 100; temporal 100; shared district 100; combined disruption 43; road fragility overlap 45; shared facility exposure 40; project-type compatibility 50.
- Municipal review: review a coordinated execution window; Rased does not merge or reschedule either project.
- Deep link: `/cockpit?pair=P007,P008`
- Evidence: Rased UOI engine and deterministic prototype project relationships.

## 3. Community-impact review — P031 + R013

- Project: `P031` — توسعة الطريق
- Road: `R013` — المحور الرئيسي بحي العارض
- District: حي العارض
- Road URI: **44/100 — Poor (حرجة وتحتاج مراجعة)**
- Project UII: **70/100 — Severe (مرتفع)**
- Potential impact radius: **1,484 m**; direct 475 m; high 950 m
- Affected sensitive facilities: **7**
- Affected districts: **2**
- Resident communication: **recommended**, with preview only; sending remains disabled.
- Strongest related coordination case: `P031 + P039`, UOI **85/100 — Critical**.
- Municipal review: review project timing, traffic management, the P031/P039 coordination opportunity, and proactive resident communication before execution.
- Deep link: `/cockpit?entity=project:P031`
- Evidence: Rased URI/UII/UOI engines and deterministic impact-zone geometry. The project location and R013 geometry are approximate prototype data; the misleading R013 line is intentionally hidden on the TomTom map.

## Truth boundaries

- TomTom supplies live traffic, incident, route, and basemap evidence when configured. It does not change URI, UII, or UOI.
- Impact zones are deterministic prototype estimates requiring field calibration.
- Approval remains human. No permit, rescheduling, resident targeting, or message delivery occurs in the prototype.
