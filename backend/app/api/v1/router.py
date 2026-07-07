"""Reserved API v1 router.

Phase 2 data endpoints are mounted at /api (e.g. /api/roads).
This router is kept for future versioned endpoints outside the data layer.
"""

from fastapi import APIRouter

api_router = APIRouter()
