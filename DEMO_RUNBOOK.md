# Rased / UrbanOS — Demo Runbook

## Startup

From the repository root, use two terminals.

Backend:

```powershell
cd backend
$env:RASED_DATA_PROFILE='extended_demo'
$env:RASED_ALLOWED_ORIGINS='http://localhost:3000'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Frontend:

```powershell
cd frontend
$env:VITE_API_BASE_URL='http://localhost:8000'
$env:VITE_RASED_DATA_PROFILE='extended_demo'
npm.cmd run dev -- --host 127.0.0.1 --port 3000
```

Set `VITE_TOMTOM_API_KEY` in the local environment for the TomTom basemap and live evidence. Never commit it. Set `VITE_TOMTOM_ENABLED=false` to verify the schematic fallback.

Open `http://localhost:3000/cockpit`. The dataset header means model data through 15 June 2025; TomTom panels carry their own live refresh timestamp.

## Canonical URLs

- Overview: `/cockpit`, then choose نظرة عامة.
- R003 road: `/cockpit?entity=road:R003`
- P007/P008 coordination: `/cockpit?pair=P007,P008`
- P031 community impact: `/cockpit?entity=project:P031`
- Judge mode: `/cockpit?mode=judge` (also reachable via وضع العرض on the map toolbar)

Judge mode is a typed, six-step journey (النظرة العامة → R003 → P007+P008 →
P031 → تقييم ما قبل التنفيذ → معاينة التواصل مع السكان) driven by السابق /
التالي and a "الخطوة X من 6" counter. It runs a preflight check before it
opens — backend connectivity, a matching frontend/backend data profile, and
every step's demo-truth case (R003, P007, P008, the P007+P008 coordination
pair, P031, R013) must resolve. **This means judge mode only starts under
`RASED_DATA_PROFILE=extended_demo`** — R013 and P031 are extended-only
cases. If any condition fails (including a direct `?mode=judge` deep link),
the tour does not open; an Arabic banner explains exactly which condition
failed. Use إنهاء الجولة وإعادة ضبط العرض to leave judge mode — it returns to
`/cockpit?view=overview` and clears every judge/selection/filter/layer state.

## Three-minute demo

1. **Overview (30 seconds).** Say: “Rased starts with the municipal case requiring attention, not a generic KPI wall.” Open R003.
2. **Road review (45 seconds).** Show URI 53, three projects, two facilities, and live TomTom evidence. Say that URI is Rased model evidence and traffic is additional live evidence.
3. **Coordination (40 seconds).** Open P007 + P008. Show UOI 75 and the Arabic evidence breakdown. Say that Rased recommends human review of a shared window; it does not merge or reschedule projects.
4. **Community impact (35 seconds).** Open P031. Show UII 70, R013 URI 44, the 1,484 m estimated zone, two districts, and seven facilities.
5. **Decision (30 seconds).** Open تقييم ما قبل التنفيذ. Show the proposed municipal review, evidence chain, resident-notification preview, and disabled approval action.

## Five-minute demo

Run the three-minute flow, then:

1. Expand TomTom incidents and alternative routes; state that they support review but do not alter scoring.
2. Open the resident message and future National Address disclosure; emphasize that targeting and delivery are not implemented.
3. Copy the recommendation and show the Arabic print layout.
4. Open الجاهزية, then قياس أثر المنتج and خطة تجريبية 10 أسابيع. End with the field-calibration and governance requirements.

## Failure and offline fallback

- If TomTom is slow, continue with Rased model evidence and use تحديث only once.
- If the key is unavailable, restart the frontend with `VITE_TOMTOM_ENABLED=false`; the interactive schematic map preserves selection, road, project, facility, and coordination context.
- If the backend disconnects, confirm port 8000, then use إعادة الاتصال. Do not claim that stale or unavailable values are live.
- If a deep link is malformed, use إعادة الضبط and reopen one of the canonical URLs above.
- If presentation mode is left in an unexpected step, use إنهاء الجولة وإعادة ضبط العرض and reopen the judge URL.
- If the frontend build's `VITE_RASED_DATA_PROFILE` does not match the backend's `RASED_DATA_PROFILE`, a red banner explains the conflict and judge mode refuses to start; redeploy both with matching profiles rather than overriding the check.
- The map always shows its actual provider status in Arabic (loading / TomTom متصل — بيانات حية / وضع احتياطي — خريطة تخطيطية / تعذر الاتصال). "بيانات حية" only appears once a live TomTom tile has actually loaded — never from API-key presence alone.

## What to claim

- Arabic-first, explainable municipal decision support.
- Deterministic URI, UII, and UOI indices.
- Live TomTom traffic evidence when configured.
- Source-aligned R003 geometry; misleading approximate road lines are hidden.
- Human-reviewed pre-execution assessment and communication preview.

## What not to claim

- No Balady, permit, National Address, SMS, official GIS, authentication, machine-learning, automated scheduling, or automated approval integration exists.
- Impact zones are not population counts or calibrated traffic simulations.
- Prototype project/facility data and approximate district extents are not authoritative municipal records.
- The pilot and impact outcomes are proposed, not completed or proven.
