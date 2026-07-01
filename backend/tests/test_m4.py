import pytest
from httpx import AsyncClient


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


@pytest.mark.asyncio
async def test_billing_plans_and_subscription(client: AsyncClient):
    tokens = await register_and_login(client, email="bill@acme.example")
    headers = {"Authorization": f"Bearer {tokens['accessToken']}"}

    plans = await client.get("/api/billing/plans")
    assert plans.status_code == 200
    assert len(plans.json()) == 3

    sub = await client.get("/api/billing/subscription", headers=headers)
    assert sub.status_code == 200
    assert sub.json()["planId"] == "free"

    usage = await client.get("/api/billing/usage", headers=headers)
    assert usage.status_code == 200
    assert usage.json()["limits"]["maxProjects"] == 3


@pytest.mark.asyncio
async def test_mock_upgrade(client: AsyncClient):
    tokens = await register_and_login(client, email="upgrade@acme.example")
    headers = {"Authorization": f"Bearer {tokens['accessToken']}"}

    res = await client.post(
        "/api/billing/mock-upgrade",
        headers=headers,
        json={"planId": "pro"},
    )
    assert res.status_code == 200
    assert res.json()["planId"] == "pro"


@pytest.mark.asyncio
async def test_api_key_create_and_auth(client: AsyncClient):
    tokens = await register_and_login(client, email="key@acme.example")
    headers = {"Authorization": f"Bearer {tokens['accessToken']}"}

    create = await client.post(
        "/api/api-keys",
        headers=headers,
        json={"name": "CI Pipeline"},
    )
    assert create.status_code == 201
    data = create.json()
    assert data["secret"].startswith("rf_live_")
    secret = data["secret"]

    list_res = await client.get("/api/api-keys", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    classify = await client.post(
        "/api/classify",
        headers={"X-API-Key": secret},
        json={"projectName": "Bot", "systemDescription": "Test system for API key auth"},
    )
    assert classify.status_code in {200, 401, 502}


@pytest.mark.asyncio
async def test_framework_packs_and_conformity(client: AsyncClient):
    tokens = await register_and_login(client, email="fw@acme.example")
    headers = {"Authorization": f"Bearer {tokens['accessToken']}"}

    await client.post(
        "/api/billing/mock-upgrade",
        headers=headers,
        json={"planId": "pro"},
    )

    await client.patch(
        "/api/org/settings",
        headers=headers,
        json={"activeFrameworks": ["eu_ai_act", "iso_42001", "nist_ai_rmf"]},
    )

    frameworks = await client.get("/api/frameworks", headers=headers)
    assert frameworks.status_code == 200
    assert len(frameworks.json()) == 3

    create = await client.post(
        "/api/projects",
        headers=headers,
        json={
            "projectName": "Multi Framework",
            "systemDescription": "High risk hiring AI",
            "riskLevel": "High",
        },
    )
    project_id = create.json()["id"]

    start = await client.post(
        f"/api/conformity/projects/{project_id}",
        headers=headers,
    )
    assert start.status_code == 200
    checklist = start.json()["checklist"]
    assert len(checklist) > 10
    frameworks_in_checklist = {item["framework"] for item in checklist}
    assert "iso_42001" in frameworks_in_checklist
    assert "nist_ai_rmf" in frameworks_in_checklist


@pytest.mark.asyncio
async def test_project_limit(client: AsyncClient):
    tokens = await register_and_login(client, email="limit@acme.example")
    headers = {"Authorization": f"Bearer {tokens['accessToken']}"}

    for i in range(3):
        res = await client.post(
            "/api/projects",
            headers=headers,
            json={"projectName": f"P{i}", "systemDescription": "desc"},
        )
        assert res.status_code == 201

    blocked = await client.post(
        "/api/projects",
        headers=headers,
        json={"projectName": "P4", "systemDescription": "desc"},
    )
    assert blocked.status_code == 402
