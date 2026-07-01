import pytest
from httpx import AsyncClient


async def register_and_login(
    client: AsyncClient, email: str = "admin@acme.example"
) -> tuple[dict, dict]:
    res = await client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "password123",
            "fullName": "Platform Admin",
            "orgName": "Admin Org",
        },
    )
    assert res.status_code == 200
    tokens = res.json()
    me = await client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {tokens['accessToken']}"},
    )
    return tokens, me.json()


@pytest.mark.asyncio
async def test_platform_admin_access(client: AsyncClient):
    import os

    from app.core.config import get_settings

    os.environ["REGFORGE_PLATFORM_ADMIN_EMAILS"] = "admin@acme.example"
    get_settings.cache_clear()

    tokens, me = await register_and_login(client)
    assert me["isPlatformAdmin"] is True

    headers = {"Authorization": f"Bearer {tokens['accessToken']}"}
    access = await client.get("/api/admin/access", headers=headers)
    assert access.status_code == 200

    stats = await client.get("/api/admin/stats", headers=headers)
    assert stats.status_code == 200
    stats_body = stats.json()
    assert stats_body["organizations"] >= 1
    assert "subscriptionsByPlan" in stats_body
    assert "apiCallsThisMonth" in stats_body


@pytest.mark.asyncio
async def test_non_admin_denied(client: AsyncClient):
    tokens, me = await register_and_login(client, email="regular@acme.example")
    assert me.get("isPlatformAdmin") is False

    headers = {"Authorization": f"Bearer {tokens['accessToken']}"}
    res = await client.get("/api/admin/stats", headers=headers)
    assert res.status_code == 403


@pytest.mark.asyncio
async def test_admin_update_user_role(client: AsyncClient):
    import os

    from app.core.config import get_settings

    os.environ["REGFORGE_PLATFORM_ADMIN_EMAILS"] = "boss@acme.example"
    get_settings.cache_clear()

    admin_tokens, _ = await register_and_login(client, email="boss@acme.example")
    user_tokens, _ = await register_and_login(client, email="engineer@acme.example")
    headers = {"Authorization": f"Bearer {admin_tokens['accessToken']}"}

    users = await client.get("/api/admin/users", headers=headers)
    target = next(u for u in users.json() if u["email"] == "engineer@acme.example")

    patch = await client.patch(
        f"/api/admin/users/{target['id']}",
        headers=headers,
        json={"role": "compliance_officer"},
    )
    assert patch.status_code == 200
    assert patch.json()["role"] == "compliance_officer"
    assert user_tokens  # keep reference


@pytest.mark.asyncio
async def test_admin_impersonate_user(client: AsyncClient):
    import os

    from app.core.config import get_settings

    os.environ["REGFORGE_PLATFORM_ADMIN_EMAILS"] = "boss@acme.example"
    get_settings.cache_clear()

    admin_tokens, _ = await register_and_login(client, email="boss@acme.example")
    _, target_user = await register_and_login(client, email="engineer@acme.example")
    headers = {"Authorization": f"Bearer {admin_tokens['accessToken']}"}

    res = await client.post(
        f"/api/admin/users/{target_user['id']}/impersonate",
        headers=headers,
    )
    assert res.status_code == 200
    data = res.json()
    assert data["user"]["email"] == "engineer@acme.example"
    assert data["accessToken"]
    assert data["refreshToken"]

    me = await client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {data['accessToken']}"},
    )
    assert me.status_code == 200
    assert me.json()["email"] == "engineer@acme.example"


@pytest.mark.asyncio
async def test_admin_cannot_impersonate_other_platform_admin(client: AsyncClient):
    import os

    from app.core.config import get_settings

    os.environ["REGFORGE_PLATFORM_ADMIN_EMAILS"] = "boss@acme.example,other@acme.example"
    get_settings.cache_clear()

    admin_tokens, _ = await register_and_login(client, email="boss@acme.example")
    _, other_admin = await register_and_login(client, email="other@acme.example")
    headers = {"Authorization": f"Bearer {admin_tokens['accessToken']}"}

    res = await client.post(
        f"/api/admin/users/{other_admin['id']}/impersonate",
        headers=headers,
    )
    assert res.status_code == 403
