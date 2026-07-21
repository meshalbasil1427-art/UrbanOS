# Vercel Deployment — منصة راصد

Private deployment notes for two Vercel projects from the same Git repository.
Use placeholders only; replace with your real project URLs after deploy.

## Backend project

| Setting | Value |
|--------|--------|
| Git repository | Same monorepo as the frontend |
| Root Directory | `backend` |
| Framework | Python / FastAPI (auto-detected) |
| Entrypoint | `main:app` (re-exports `app.main:app`; also discoverable as `app/main.py`) |
| Install | From `requirements.txt` / `pyproject.toml` |

### Required environment variables

| Name | Example / notes |
|------|-----------------|
| `RASED_ALLOWED_ORIGINS` | Comma-separated frontend origins, e.g. `https://YOUR-FRONTEND-PROJECT.vercel.app` (no wildcard `*`) |

Localhost origins (`http://localhost:5173`, `http://localhost:3000`) remain allowed by default for development.

### Health and docs (after backend deploy)

- Health: `https://YOUR-BACKEND-PROJECT.vercel.app/health`
- OpenAPI docs: `https://YOUR-BACKEND-PROJECT.vercel.app/docs`
- OpenAPI JSON: `https://YOUR-BACKEND-PROJECT.vercel.app/openapi.json`

## Frontend project

| Setting | Value |
|--------|--------|
| Git repository | Same monorepo as the backend |
| Root Directory | `frontend` |
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` (default) |

### Required environment variables

| Name | Notes |
|------|--------|
| `VITE_API_BASE_URL` | Backend origin only, no trailing slash — e.g. `https://YOUR-BACKEND-PROJECT.vercel.app` |
| `VITE_GOOGLE_MAPS_API_KEY` | From Google Cloud; never commit |
| `VITE_GOOGLE_MAPS_MAP_ID` | Map ID paired with the API key |

SPA note: the frontend has one canonical browser route, `/cockpit`, plus the
legacy `/` entry. `frontend/vercel.json` rewrites direct requests to
`index.html`, so shared cockpit links and refreshes resolve through the Vite
application. Production API calls use `VITE_API_BASE_URL`; the rewrite does not
change backend contracts.

### Google Maps domain restriction

In Google Cloud Console, restrict the Maps JavaScript API key HTTP referrers to:

- `https://YOUR-FRONTEND-PROJECT.vercel.app/*`
- optional preview hosts if you use Vercel preview deployments
- local: `http://localhost:5173/*`

Do not commit `.env.local` or API keys.

## Deployment order

1. Deploy the **backend** project (Root Directory: `backend`).
2. Copy the backend production URL.
3. Set frontend `VITE_API_BASE_URL` to that backend URL (no trailing slash).
4. Deploy the **frontend** project (Root Directory: `frontend`).
5. Set backend `RASED_ALLOWED_ORIGINS` to the frontend production URL.
6. Redeploy the **backend** so CORS picks up the new origin.
7. Open `/cockpit`, refresh a road/project deep link, and confirm map load, KPI
   strip, and decision requests succeed.

## Local development reminder

- Backend: run from `backend` (e.g. uvicorn `app.main:app`).
- Frontend: leave `VITE_API_BASE_URL` empty so Vite proxies `/api` and `/health` to `http://localhost:8000`.
