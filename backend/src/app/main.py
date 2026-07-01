"""RegForge AI API application factory."""

from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import __version__
from app.api.routes import (
    admin,
    api_keys,
    audit,
    auth,
    billing,
    compliance,
    config,
    conformity,
    frameworks,
    github,
    health,
    import_data,
    monitoring,
    projects,
)
from app.core.config import get_settings
from app.core.logging import configure_logging, get_logger
from app.core.middleware import AccessLogMiddleware, RequestIdMiddleware, SecurityHeadersMiddleware
from app.db.session import create_all, get_session_factory
from app.services.demo import seed_demo_account
from app.services.dev_accounts import seed_dev_accounts
from app.services.scheduler import monitor_scheduler_loop

logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    configure_logging(
        level=get_settings().log_level,
        json_logs=get_settings().json_logs,
    )
    settings = get_settings()

    if settings.is_production and settings.uses_default_secret:
        raise RuntimeError("REGFORGE_SECRET_KEY must be set to a strong value in production.")

    if settings.is_production and settings.seed_demo_account:
        logger.warning(
            "REGFORGE_SEED_DEMO_ACCOUNT is set but demo is disabled in production"
        )

    if settings.is_production and settings.seed_dev_accounts:
        logger.warning(
            "REGFORGE_SEED_DEV_ACCOUNTS is set but dev accounts are disabled in production"
        )

    if settings.auto_create_tables:
        await create_all()

    factory = get_session_factory()
    async with factory() as db:
        if settings.dev_accounts_enabled:
            await seed_dev_accounts(db, settings)
        if settings.demo_enabled:
            await seed_demo_account(db, settings)

    stop_event = asyncio.Event()
    scheduler_task = asyncio.create_task(monitor_scheduler_loop(stop_event))

    logger.info("RegForge API started (env=%s)", settings.environment)
    yield
    stop_event.set()
    scheduler_task.cancel()
    try:
        await scheduler_task
    except asyncio.CancelledError:
        pass


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="RegForge AI API",
        version=__version__,
        description="Developer-first EU AI Act compliance automation.",
        lifespan=lifespan,
    )
    app.add_middleware(SecurityHeadersMiddleware)
    app.add_middleware(AccessLogMiddleware)
    app.add_middleware(RequestIdMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception):
        logger.exception("unhandled error: %s", exc)
        return JSONResponse(status_code=500, content={"detail": "Internal server error"})

    app.include_router(health.router, prefix="/api")
    app.include_router(config.router, prefix="/api")
    app.include_router(auth.router, prefix="/api")
    app.include_router(compliance.router, prefix="/api")
    app.include_router(projects.router, prefix="/api")
    app.include_router(audit.router, prefix="/api")
    app.include_router(monitoring.router, prefix="/api")
    app.include_router(conformity.router, prefix="/api")
    app.include_router(github.router, prefix="/api")
    app.include_router(import_data.router, prefix="/api")
    app.include_router(admin.router, prefix="/api")
    app.include_router(billing.router, prefix="/api")
    app.include_router(api_keys.router, prefix="/api")
    app.include_router(frameworks.router, prefix="/api")
    return app


app = create_app()
