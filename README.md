# UrbanOS

Production-ready monorepo skeleton for UrbanOS.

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

- Python 3.12
- Node.js 20+

## Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate   # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload
```

For development (tests, linting):

```bash
pip install -r requirements-dev.txt
pytest ../tests/backend
```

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
