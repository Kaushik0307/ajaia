"""FastAPI application entry point.

Responsible only for wiring: creating the app, configuring middleware,
registering exception handlers, mounting routers, and bootstrapping the DB.
"""

import logging
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.router import api_router
from app.core.config import settings
from app.core.exceptions import DomainError
from app.db.base import Base
from app.db.seed import run_seed
from app.db.session import engine

# Import models so their tables register on Base.metadata before create_all.
import app.models  # noqa: F401

logger = logging.getLogger("docflow")


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncGenerator[None, None]:
    """Create tables and seed demo data on boot."""
    Base.metadata.create_all(bind=engine)
    run_seed()
    logger.info("DocFlow API started and database seeded.")
    yield


def create_app() -> FastAPI:
    """Application factory."""
    app = FastAPI(
        title=settings.PROJECT_NAME,
        version="1.0.0",
        description="A lightweight collaborative document workspace.",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(DomainError)
    async def domain_error_handler(_: Request, exc: DomainError) -> JSONResponse:
        """Translate domain errors into clean HTTP responses."""
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})

    @app.get("/", tags=["health"])
    def root() -> dict[str, str]:
        return {"status": "ok", "service": settings.PROJECT_NAME}

    @app.get("/health", tags=["health"])
    def health() -> dict[str, str]:
        return {"status": "healthy"}

    app.include_router(api_router, prefix=settings.API_V1_PREFIX)
    return app


app = create_app()
