"""In-memory sliding-window rate limiting (single-instance; use Redis for multi-replica)."""

from __future__ import annotations

import asyncio
from collections import defaultdict
from time import monotonic

from fastapi import HTTPException, Request


class SlidingWindowRateLimiter:
    def __init__(self, max_requests: int, window_seconds: float = 60.0) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, list[float]] = defaultdict(list)
        self._lock = asyncio.Lock()

    async def enforce(self, key: str) -> None:
        now = monotonic()
        async with self._lock:
            window_start = now - self.window_seconds
            hits = [t for t in self._hits[key] if t > window_start]
            if len(hits) >= self.max_requests:
                raise HTTPException(
                    status_code=429,
                    detail="Too many requests. Try again later.",
                )
            hits.append(now)
            self._hits[key] = hits


def client_key(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client:
        return request.client.host
    return "unknown"


auth_rate_limiter = SlidingWindowRateLimiter(max_requests=20, window_seconds=60.0)
compliance_rate_limiter = SlidingWindowRateLimiter(max_requests=60, window_seconds=60.0)


async def enforce_auth_rate_limit(request: Request) -> None:
    await auth_rate_limiter.enforce(client_key(request))


async def enforce_compliance_rate_limit(request: Request) -> None:
    await compliance_rate_limiter.enforce(client_key(request))
