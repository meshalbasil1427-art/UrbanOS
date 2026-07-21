# UrbanOS

Arabic-first municipal decision-support prototype for UrbanOS / Rased.

## Structure

```
UrbanOS/
├── backend/     # FastAPI (Clean Architecture, Repository Pattern)
├── frontend/    # React + Vite + TailwindCSS
├── docs/        # Project documentation
├── data/        # Local data storage
└── tests/       # Integration and E2E tests
```

## Prerequisites

- Python 3.12.x (the supported range is `>=3.12,<3.13`; do not use 3.13+)
- Node.js 20+

## Backend

```bash
cd backend
py -3.12 -m venv .venv
.venv\Scripts\activate   # Windows
python --version          # Must report Python 3.12.x
pip install -r requirements.txt
uvicorn app.main:app --reload
```

For development (tests, linting):

```bash
pip install -r requirements-dev.txt
pytest ../tests/backend
ruff check app ../tests/backend
```

The backend uses a package-local `app/` source layout. The documented test command must be
run from `backend/`, where `app` is importable. Running `pytest tests/backend` from the
repository root without installing the backend package or adding `backend` to `PYTHONPATH`
fails with `ModuleNotFoundError: app`.

To run the same suite from the repository root in PowerShell:

```powershell
$env:PYTHONPATH = (Resolve-Path .\backend).Path
.\backend\.venv\Scripts\python.exe -m pytest tests\backend
```

If an existing `.venv` reports any Python version other than 3.12.x, recreate it manually
with Python 3.12 before development or validation. Project tooling must not silently replace
a developer's environment.

- API docs (Swagger): http://localhost:8000/docs
- Health check: http://localhost:8000/health

## Frontend

```bash
cd frontend
npm install
npm run dev
```

## License

Proprietary.
