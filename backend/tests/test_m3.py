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
async def test_monitoring_enable_and_check(client: AsyncClient):
    tokens = await register_and_login(client, email="mon@acme.example")
    headers = {"Authorization": f"Bearer {tokens['accessToken']}"}

    await client.post(
        "/api/billing/mock-upgrade",
        headers=headers,
        json={"planId": "pro"},
    )

    create = await client.post(
        "/api/projects",
        headers=headers,
        json={
            "projectName": "Drift Bot",
            "systemDescription": "Monitored system",
            "riskScore": 70,
            "scanScore": 85,
        },
    )
    project_id = create.json()["id"]

    enable = await client.put(
        f"/api/monitoring/projects/{project_id}",
        headers=headers,
        json={"enabled": True, "intervalHours": 12, "resetBaseline": True},
    )
    assert enable.status_code == 200
    assert enable.json()["enabled"] is True

    check = await client.post(
        f"/api/monitoring/projects/{project_id}/check",
        headers=headers,
    )
    assert check.status_code == 200


@pytest.mark.asyncio
async def test_conformity_workflow(client: AsyncClient):
    tokens = await register_and_login(client, email="conf@acme.example")
    headers = {"Authorization": f"Bearer {tokens['accessToken']}"}

    create = await client.post(
        "/api/projects",
        headers=headers,
        json={
            "projectName": "High Risk Bot",
            "systemDescription": "Needs conformity",
            "riskLevel": "High-Risk",
        },
    )
    project_id = create.json()["id"]

    start = await client.post(f"/api/conformity/projects/{project_id}", headers=headers)
    assert start.status_code == 200
    assessment = start.json()
    assert assessment["status"] == "draft"
    assert len(assessment["checklist"]) >= 8

    step_id = assessment["checklist"][0]["id"]
    patch = await client.patch(
        f"/api/conformity/{assessment['id']}/steps/{step_id}",
        headers=headers,
        json={"completed": True, "notes": "Done"},
    )
    assert patch.status_code == 200


@pytest.mark.asyncio
async def test_github_oauth_start_without_config(client: AsyncClient):
    tokens = await register_and_login(client, email="oauth@acme.example")
    headers = {"Authorization": f"Bearer {tokens['accessToken']}"}

    res = await client.get(
        "/api/integrations/github/oauth/start?repoFullName=acme/repo",
        headers=headers,
    )
    assert res.status_code == 200
    body = res.json()
    assert body["oauthConfigured"] is False
    assert body["mockAvailable"] is True
