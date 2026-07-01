import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_dev_info(client: AsyncClient):
    res = await client.get("/api/auth/dev-info")
    assert res.status_code == 200
    data = res.json()
    assert data["available"] is True
    assert data["admin"]["email"] == "admin@regforge.example"
    assert data["mockUser"]["email"] == "user@regforge.example"


@pytest.mark.asyncio
async def test_dev_admin_login(client: AsyncClient):
    import os

    from app.core.config import get_settings

    os.environ["REGFORGE_PLATFORM_ADMIN_EMAILS"] = "admin@regforge.example"
    get_settings.cache_clear()

    res = await client.post(
        "/api/auth/login",
        json={"email": "admin@regforge.example", "password": "admin12345"},
    )
    assert res.status_code == 200
    tokens = res.json()

    me = await client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {tokens['accessToken']}"},
    )
    assert me.status_code == 200
    assert me.json()["isPlatformAdmin"] is True


@pytest.mark.asyncio
async def test_dev_mock_user_login(client: AsyncClient):
    res = await client.post(
        "/api/auth/login",
        json={"email": "user@regforge.example", "password": "user12345"},
    )
    assert res.status_code == 200
    tokens = res.json()

    me = await client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {tokens['accessToken']}"},
    )
    assert me.status_code == 200
    assert me.json()["email"] == "user@regforge.example"
    assert me.json()["isPlatformAdmin"] is False
