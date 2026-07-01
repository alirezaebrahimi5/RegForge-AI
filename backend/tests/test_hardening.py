"""Production hardening tests."""

from __future__ import annotations

import os

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import get_settings
from app.db.base import Base
from app.db.session import get_db
from app.main import create_app


@pytest.fixture
async def prod_client():
    os.environ["REGFORGE_ENVIRONMENT"] = "production"
    os.environ["REGFORGE_SECRET_KEY"] = "prod-test-secret-key-minimum-32-chars!!"
    os.environ["REGFORGE_SEED_DEMO_ACCOUNT"] = "true"
    get_settings.cache_clear()

    from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(engine, expire_on_commit=False)

    async def override_get_db():
        async with session_factory() as session:
            yield session

    application = create_app()
    application.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=application)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    application.dependency_overrides.clear()
    await engine.dispose()

    os.environ["REGFORGE_ENVIRONMENT"] = "development"
    get_settings.cache_clear()


@pytest.mark.asyncio
async def test_request_id_header_present(client: AsyncClient):
    res = await client.get("/api/health")
    assert res.status_code == 200
    assert res.headers.get("X-Request-ID")


@pytest.mark.asyncio
async def test_security_headers_present(client: AsyncClient):
    res = await client.get("/api/health")
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "DENY"


@pytest.mark.asyncio
async def test_ready_checks_database(client: AsyncClient):
    res = await client.get("/api/health/ready")
    assert res.status_code == 200
    assert res.json()["database"] == "ok"


@pytest.mark.asyncio
async def test_demo_disabled_in_production(prod_client: AsyncClient):
    info = await prod_client.get("/api/auth/demo-info")
    assert info.json()["available"] is False

    login = await prod_client.post("/api/auth/demo-login")
    assert login.status_code == 404


@pytest.mark.asyncio
async def test_compliance_requires_auth_in_production(prod_client: AsyncClient):
    res = await prod_client.post(
        "/api/classify",
        json={"projectName": "Bot", "systemDescription": "Test system"},
    )
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_mock_github_blocked_in_production(prod_client: AsyncClient):
    register = await prod_client.post(
        "/api/auth/register",
        json={
            "email": "gh@acme.example",
            "password": "password123",
            "fullName": "GH User",
            "orgName": "Acme",
        },
    )
    headers = {"Authorization": f"Bearer {register.json()['accessToken']}"}

    res = await prod_client.post(
        "/api/integrations/github/connect",
        headers=headers,
        json={"repoFullName": "acme/repo", "accessToken": "", "mock": True},
    )
    assert res.status_code == 400


@pytest.mark.asyncio
async def test_auth_rate_limited(client: AsyncClient):
    from app.core import ratelimit

    original = ratelimit.auth_rate_limiter.max_requests
    ratelimit.auth_rate_limiter._hits.clear()
    ratelimit.auth_rate_limiter.max_requests = 5
    try:
        statuses = []
        for _ in range(5):
            res = await client.post(
                "/api/auth/login",
                json={"email": "nobody@acme.example", "password": "wrongpassword12"},
            )
            statuses.append(res.status_code)

        blocked = await client.post(
            "/api/auth/login",
            json={"email": "nobody@acme.example", "password": "wrongpassword12"},
        )
        assert blocked.status_code == 429
        assert 429 not in statuses[:4]
    finally:
        ratelimit.auth_rate_limiter.max_requests = original
        ratelimit.auth_rate_limiter._hits.clear()


@pytest.mark.asyncio
async def test_login_returns_access_and_refresh(client: AsyncClient):
    await client.post(
        "/api/auth/register",
        json={
            "email": "tokens@acme.example",
            "password": "password123",
            "fullName": "Token User",
            "orgName": "Acme",
        },
    )
    res = await client.post(
        "/api/auth/login",
        json={"email": "tokens@acme.example", "password": "password123"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "accessToken" in data
    assert "refreshToken" in data
