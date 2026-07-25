# Deployment Environment Plan (P0)

This is a **plan only** — no Vercel project, environment variable, or
production deployment was touched by this change. It records what a
deployer should set so the running demo is truthful end to end, and lets
command leadership review before anything is applied.

## Backend

```
RASED_DATA_PROFILE=extended_demo
```

This switches `Settings.DATA_DIR` to
`backend/app/data/profiles/extended_demo`, which is what makes R013 and P031
(and the rest of the extended cases) resolve. `RASED_ALLOWED_ORIGINS` should
continue to list the deployed frontend origin(s) as it already does; nothing
about CORS changes in this batch.

## Frontend

```
VITE_RASED_DATA_PROFILE=extended_demo
```

This is the **build-time expectation** only. It must match the backend's
actual `RASED_DATA_PROFILE` above — the running app checks this itself at
runtime via `GET /api/meta/model-context` and shows a red Arabic banner
(and refuses to start judge mode) if the two ever disagree, so a
misconfigured deploy is surfaced to the user rather than silently shown as
if it were extended data.

`VITE_API_BASE_URL` and `VITE_TOMTOM_API_KEY` are unaffected by this change
and keep whatever values the existing deployment already uses.

## Why this matters for judge mode specifically

Judge mode's preflight check requires R003, P007, P008, the P007+P008
coordination pair, P031, and R013 to all resolve. R013 and P031 only exist
under `extended_demo`. Deploying the backend on `baseline` (the default)
would leave judge mode permanently blocked with an explanatory banner — by
design, not as a bug — so both env vars above must be set together for the
demo/judging environment.

## Rollout note

No code in this batch depends on these variables being changed — the
defaults (`baseline` for both) remain fully functional; they simply show
fewer documented cases and keep judge mode gated off, which is the correct,
honest baseline behavior. Setting `extended_demo` on both sides is only
required for the full six-case demo/judging walkthrough.
