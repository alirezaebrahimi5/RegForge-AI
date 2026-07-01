"""Background monitoring scheduler."""

from __future__ import annotations

import asyncio

from app.core.config import get_settings
from app.core.logging import get_logger
from app.db.session import get_session_factory
from app.services.monitoring import run_due_monitors

logger = get_logger(__name__)


async def monitor_scheduler_loop(stop_event: asyncio.Event) -> None:
    settings = get_settings()
    if not settings.monitor_enabled:
        logger.info("monitor scheduler disabled")
        return

    interval = max(settings.monitor_interval_minutes, 1) * 60
    logger.info("monitor scheduler started (interval=%ss)", interval)

    while not stop_event.is_set():
        try:
            factory = get_session_factory()
            async with factory() as db:
                count = await run_due_monitors(db)
                if count:
                    logger.info("monitor scheduler processed %s project(s)", count)
        except Exception:
            logger.exception("monitor scheduler error")

        try:
            await asyncio.wait_for(stop_event.wait(), timeout=interval)
        except TimeoutError:
            continue
