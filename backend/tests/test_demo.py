import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_demo_login(client: AsyncClient):
    info = await client.get("/api/auth/demo-info")
    assert info.status_code == 200
    assert info.json()["available"] is True

    res = await client.post("/api/auth/demo-login")
    assert res.status_code == 200
    tokens = res.json()
    assert "accessToken" in tokens

    me = await client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {tokens['accessToken']}"},
    )
    assert me.status_code == 200
    assert me.json()["email"] == "demo@regforge.example"


@pytest.mark.asyncio
async def test_public_config(client: AsyncClient):
    res = await client.get("/api/config/public")
    assert res.status_code == 200
    data = res.json()
    assert data["mockBillingAvailable"] is True
    assert "premiumFeatures" in data
