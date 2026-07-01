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
async def test_health(client: AsyncClient):
    res = await client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_classify_requires_fields(client: AsyncClient):
    res = await client.post("/api/classify", json={"projectName": "x"})
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_register_login_and_project_crud(client: AsyncClient):
    tokens = await register_and_login(client)
    headers = {"Authorization": f"Bearer {tokens['accessToken']}"}

    create = await client.post(
        "/api/projects",
        headers=headers,
        json={
            "projectName": "Resume Bot",
            "systemDescription": "Screens candidates",
            "riskLevel": "High-Risk",
            "riskScore": 80,
        },
    )
    assert create.status_code == 201
    project = create.json()
    assert project["projectName"] == "Resume Bot"

    listed = await client.get("/api/projects", headers=headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    audit = await client.get("/api/audit", headers=headers)
    assert audit.status_code == 200
    assert any(e["action"] == "classify" for e in audit.json())


@pytest.mark.asyncio
async def test_github_mock_connect(client: AsyncClient):
    tokens = await register_and_login(client, email="gh@acme.example")
    headers = {"Authorization": f"Bearer {tokens['accessToken']}"}

    res = await client.post(
        "/api/integrations/github/connect",
        headers=headers,
        json={"repoFullName": "acme/hiring-ai", "accessToken": "", "mock": True},
    )
    assert res.status_code == 200
    assert res.json()["connected"] is True


@pytest.mark.asyncio
async def test_audit_export_markdown(client: AsyncClient):
    tokens = await register_and_login(client, email="audit@acme.example")
    headers = {"Authorization": f"Bearer {tokens['accessToken']}"}
    res = await client.get("/api/audit/export?format=markdown", headers=headers)
    assert res.status_code == 200
    assert "RegForge AI" in res.text
