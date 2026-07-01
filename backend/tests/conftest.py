"""Test fixtures."""

from __future__ import annotations

import os

import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

os.environ["REGFORGE_DATABASE_URL"] = "sqlite+aiosqlite:///:memory:"
os.environ["REGFORGE_AUTO_CREATE_TABLES"] = "true"
os.environ["REGFORGE_SECRET_KEY"] = "test-secret-key-for-jwt-signing-32b"
os.environ["REGFORGE_SEED_DEMO_ACCOUNT"] = "true"
os.environ["REGFORGE_SEED_DEV_ACCOUNTS"] = "true"
os.environ["REGFORGE_PLATFORM_ADMIN_EMAILS"] = "admin@regforge.example"

from app.core.config import get_settings
from app.db.base import Base
from app.db.session import get_db
from app.main import create_app
from app.services.demo import seed_demo_account
from app.services.dev_accounts import seed_dev_accounts

get_settings.cache_clear()


@pytest_asyncio.fixture
async def app():
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(engine, expire_on_commit=False)

    async def override_get_db():
        async with session_factory() as session:
            yield session

    application = create_app()
    application.dependency_overrides[get_db] = override_get_db

    settings = get_settings()
    async with session_factory() as db:
        await seed_dev_accounts(db, settings)
        await seed_demo_account(db, settings)

    yield application
    application.dependency_overrides.clear()
    await engine.dispose()


@pytest_asyncio.fixture
async def client(app):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


async def register_and_login(client: AsyncClient, email: str = "lead@acme.example") -> dict:
    res = await client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "password123",
            "fullName": "Compliance Lead",
            "orgName": "Acme AI",
        },
    )
    assert res.status_code == 200
    return res.json()
