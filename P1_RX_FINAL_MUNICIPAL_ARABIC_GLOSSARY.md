# P1-RX — Final Municipal Arabic Glossary

Every Arabic term a municipal reviewer sees, in one place, with its
English gloss, what it actually means, and — where this batch changed
it — why. Source files: `frontend/src/lib/displayLabels.ts`,
`mapCopy.ts`, `decisionLabels.ts`, `conflictUtils.ts`,
`preliminaryExecutionUtils.ts`, `judgeJourney.ts`.

## Geography and identity (HD-01/HD-02/HD-03/HD-04)

| Arabic | English gloss | Meaning |
|---|---|---|
| محور تحليلي نموذجي ضمن نطاق العرض | "Prototype analytical corridor within the demo scope" | Shown instead of a road name when the road's identity could not be verified against real Riyadh geometry — never a real road name. |
| نطاق تحليل نموذجي | "Prototype analysis zone" | Shown instead of a district name for an area the audit explicitly modeled as a declared prototype zone, not an OSM-sourced boundary. |
| ضمن نطاق نموذجي — الربط بالحي غير مثبت هندسيًا | "Within a prototype scope — the link to the district is not geometrically established" | Shown for a road whose real-world district could not be confirmed at all (the "unresolved" state) — distinct from a declared prototype zone, because here the honest answer is "we don't know," not "we modeled a placeholder." |
| جهة مياه / كهرباء / اتصالات / بلدية — نموذج عرض | "Water/Electricity/Telecom/Municipal agency — demo model" | Generic agency label (HD-04). No real utility company or department name is ever attached to a synthetic project. |
| مرفق نموذجي ضمن بيانات العرض | "Prototype facility within the demo data" | Generic facility classification (HD-03) — paired with type-specific generic labels below rather than any real institution's name. |
| مركز صحي / مدرسة / مسجد / مركز دفاع مدني ضمن نطاق التأثر | "Health center / school / mosque / civil-defense center within the affected scope" | Generic facility-type labels shown in impact/notice contexts — never the facility's real proper name. |
| بيانات مكانية تقريبية للنموذج الأولي وليست بيانات GIS رسمية | "Approximate spatial data for the prototype, not official GIS data" | The standing disclaimer on every geography-bearing view. |

## Road condition and status

| Arabic | English gloss | Meaning |
|---|---|---|
| حالة ممتازة / جيدة / مقبولة | "Excellent / good / acceptable condition" | URI bands Excellent/Good/Fair (≥60). |
| ضعيفة وتحتاج مراجعة | "Weak, needs review" | URI Poor band (40–59). |
| حرجة وتحتاج مراجعة | "Critical, needs review" | URI Critical band (0–39). |
| عام واحد تقريبًا / عامان تقريبًا / N أعوام تقريبًا / N عامًا تقريبًا | "About one year / about two years / about N years" | Road surface age (HD-06), with correct Arabic number agreement — replaces the earlier incorrect blanket "N سنة" pattern, which is wrong Arabic for 3+ years. |

## Project impact

| Arabic | English gloss | Meaning |
|---|---|---|
| منخفض / متوسط / مرتفع / شديد / حرج | "Low / moderate / high / severe / critical" | UII bands, in increasing order of disruption (higher = more disruptive, never "more valuable"). |
| أثر المشروع | "Project impact" | The UII metric's plain-language name in the UI — never called a "danger score." |

## Coordination (HD-08)

| Arabic | English gloss | Meaning |
|---|---|---|
| فرصة التنسيق / فرص للمراجعة | "Coordination opportunity / opportunities for review" | UOI's framing — replaces the earlier "تعارض" (conflict) / "كشف تعارض" (conflict detection) language this batch removed, since UOI never detects an actual scheduling collision. |
| منخفضة / متوسطة / عالية / مرتفعة / مرتفعة جدًا | "Low / moderate / high / strong / very high" | UOI bands. The Critical-band label was corrected from the technical-sounding "حرج" to "مرتفعة جدًا" to match "higher = stronger opportunity," not danger. |
[N] زوجًا مرشحًا للفحص | "[N] candidate pairs for review" | `ProjectConflictsView.tsx` — HD-10: every valid project pair is a *candidate*, counted live from the running dataset, never a hardcoded total that would silently go stale as the dataset size changes. |
| حالة عالية الأولوية للمراجعة (70 فأكثر) | "High-priority case for review (70 or above)" | The subset of candidate pairs actually crossing the Strong/Critical threshold — explicitly distinguished from the general candidate set. |
| تستدعي الحالة مراجعة التوقيت بين الجهات ذات العلاقة | "The case calls for a timing review between the relevant agencies" | The municipal recommendation text for a coordination case — a review *recommendation*, never "يُقترح مراجعة الدمج أو إعادة الجدولة" (merge/reschedule suggestion) or "اعتماد التنفيذ" (execution approval), both forbidden as implying authority RASED does not have. |

## Execution timing and routing (HD-09)

| Arabic | English gloss | Meaning |
|---|---|---|
| لا تتوفر بيانات كافية لاقتراح موعد تنفيذ موثوق. يُحدد التوقيت بالتنسيق مع إدارة الحركة والجهة المنفذة. | "Insufficient data to suggest a reliable execution date. Timing is set in coordination with traffic management and the executing agency." | `NO_RELIABLE_TIMING_SUGGESTION_AR` — the honest replacement for any "نافذة تنفيذ" (execution window) claim; RASED does not schedule or approve timing. |
| طرق متصلة قريبة في نموذج الشبكة | "Nearby connected roads in the network model" | `NEARBY_NETWORK_ROADS_TITLE_AR` — context-only list of adjacent roads. |
| لا تمثل مسارات تحويل مروري معتمدة | "Does not represent approved traffic-diversion routes" | `NEARBY_NETWORK_ROADS_CAVEAT_AR` — the caption that stops the nearby-roads list from reading as a computed alternative/diversion route ("مسار بديل"/"مسارات بديلة", both forbidden). |
| هذه قراءات مساندة للمراجعة، وليست جدولة آلية للأعمال | "These are supporting readings for review, not automated scheduling of works" | `TRAFFIC_EVIDENCE_CAVEAT_AR` — traffic figures are explicitly framed as review support, never as live sensor data or an automated schedule. |

## Dates and evidence context

| Arabic | English gloss | Meaning |
|---|---|---|
| بيانات النموذج حتى 15 يونيو 2025 | "Model data as of 15 June 2025" | `MAP_MODEL_BADGE_UNTIL_AR` — the fixed prototype reference date, shown with a full Arabic month name — never a raw ISO string in a user-facing surface. |
| من [تاريخ] إلى [تاريخ] | "From [date] to [date]" | Project date ranges, formatted through `formatModelReferenceDateAr` — never raw ISO (`2025-04-15`) in the journey. |
| — مخفاة | "— hidden" | Layer-toggle suffix shown when an off layer's count is hidden from the visible total, rather than silently zeroing the count (which would misstate how much data exists). |

## Judge Mode journey (HD-07, Commit F)

| Arabic | English gloss | Meaning |
|---|---|---|
| R001 — موثوقية الطريق | "R001 — road reliability" | Step 2: King Salman Road, the one real, geometry-confirmed road used as the road-reliability case after recalculation. |
| P001 + P002 — فرصة التنسيق | "P001+P002 — coordination opportunity" | Step 3: the road-resurfacing and pipeline-replacement projects on R001, both real and genuinely temporally overlapping. |
| P002 — أثر المشروع | "P002 — project impact" | Step 4: the pipeline-replacement project, tied for the dataset's highest UII and sitting on the one verified real/temporally-consistent road. |
| تقييم ما قبل التنفيذ | "Pre-execution assessment" | Step 5: re-uses R001 to assess the road before any new work begins on the same corridor. |
| معاينة التواصل مع السكان | "Resident communication preview" | Step 6: the resident-notice preview for P002's affected scope on R001. |
