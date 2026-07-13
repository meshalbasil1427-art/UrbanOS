"""Thin ASGI entry for hosts that expect backend/main.py.

Re-exports the existing FastAPI application from app.main.
"""

from app.main import app

__all__ = ["app"]
