from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.data_router import data_router
from app.api.v1.health import router as health_router
from app.core.config import settings
from app.core.dependencies import get_data_integrity_service, get_graph_registry_service
from app.core.logging import configure_logging


@asynccontextmanager
async def lifespan(application: FastAPI):
    """Run startup validation and build the knowledge graph."""
    get_data_integrity_service().validate_all()
    await get_graph_registry_service().rebuild()
    yield


def create_app() -> FastAPI:
    configure_logging()

    application = FastAPI(
        title=settings.PROJECT_NAME,
        version=settings.VERSION,
        description="UrbanOS API — Data Layer + Knowledge Graph",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health_router)
    application.include_router(data_router, prefix="/api")

    return application


app = create_app()
