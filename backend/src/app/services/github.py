"""GitHub integration and webhook handling."""

from __future__ import annotations

import hashlib
import hmac
import logging
from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.models import GitHubIntegration, Project
from app.schemas.compliance import CodeFile, ScanRepoRequest
from app.services.compliance_engine import scan_repository

logger = logging.getLogger(__name__)


def verify_webhook_signature(secret: str, body: bytes, signature_header: str | None) -> bool:
    if not signature_header or not signature_header.startswith("sha256="):
        return False
    expected = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(f"sha256={expected}", signature_header)


async def connect_github(
    db: AsyncSession,
    *,
    org_id: str,
    repo_full_name: str,
    access_token: str,
    webhook_secret: str | None,
    default_project_id: str | None,
    auth_method: str = "mock",
    github_login: str | None = None,
) -> GitHubIntegration:
    existing = await db.scalar(
        select(GitHubIntegration).where(GitHubIntegration.org_id == org_id)
    )
    if existing:
        existing.repo_full_name = repo_full_name
        existing.access_token = access_token
        existing.webhook_secret = webhook_secret
        existing.default_project_id = default_project_id
        existing.auth_method = auth_method
        existing.github_login = github_login
        await db.commit()
        await db.refresh(existing)
        return existing

    integration = GitHubIntegration(
        org_id=org_id,
        repo_full_name=repo_full_name,
        access_token=access_token,
        webhook_secret=webhook_secret,
        default_project_id=default_project_id,
        auth_method=auth_method,
        github_login=github_login,
    )
    db.add(integration)
    await db.commit()
    await db.refresh(integration)
    return integration


async def get_github_integration(db: AsyncSession, org_id: str) -> GitHubIntegration | None:
    return await db.scalar(
        select(GitHubIntegration).where(GitHubIntegration.org_id == org_id)
    )


async def disconnect_github(db: AsyncSession, org_id: str) -> None:
    integration = await get_github_integration(db, org_id)
    if integration:
        await db.delete(integration)
        await db.commit()


async def fetch_push_files(
    settings: Settings,
    integration: GitHubIntegration,
    payload: dict[str, Any],
) -> list[CodeFile]:
    """Fetch changed files from a push event, or return mock content in dev."""
    commits = payload.get("commits") or []
    names: set[str] = set()
    for commit in commits:
        for key in ("added", "modified"):
            names.update(commit.get(key) or [])

    if not names:
        return [CodeFile(name="README.md", content="# No changed files in payload")]

    if integration.access_token.startswith("mock-"):
        return [
            CodeFile(name=name, content=f"# Mock scan for {name}\nprint('hello')")
            for name in sorted(names)[:5]
        ]

    files: list[CodeFile] = []
    headers = {
        "Authorization": f"Bearer {integration.access_token}",
        "Accept": "application/vnd.github+json",
    }
    async with httpx.AsyncClient(timeout=30) as client:
        for name in sorted(names)[:5]:
            url = f"https://api.github.com/repos/{integration.repo_full_name}/contents/{name}"
            res = await client.get(url, headers=headers)
            if res.status_code != 200:
                continue
            data = res.json()
            if isinstance(data, dict) and data.get("content"):
                import base64

                raw = base64.b64decode(data["content"]).decode("utf-8", errors="replace")
                files.append(CodeFile(name=name, content=raw[:8000]))
    return files or [CodeFile(name="README.md", content="# Unable to fetch files")]


async def post_pr_comment(
    integration: GitHubIntegration,
    payload: dict[str, Any],
    score: int,
    critical_count: int,
) -> None:
    if integration.access_token.startswith("mock-"):
        logger.info(
            "mock PR comment for %s: score=%s critical=%s",
            integration.repo_full_name,
            score,
            critical_count,
        )
        return

    pr_number = payload.get("pull_request", {}).get("number")
    if not pr_number:
        return

    body = (
        f"## RegForge Compliance Scan\n\n"
        f"- **Score:** {score}/100\n"
        f"- **Critical findings:** {critical_count}\n\n"
        "Review full results in your RegForge dashboard."
    )
    url = f"https://api.github.com/repos/{integration.repo_full_name}/issues/{pr_number}/comments"
    headers = {
        "Authorization": f"Bearer {integration.access_token}",
        "Accept": "application/vnd.github+json",
    }
    async with httpx.AsyncClient(timeout=30) as client:
        await client.post(url, headers=headers, json={"body": body})


async def handle_push_webhook(
    db: AsyncSession,
    settings: Settings,
    integration: GitHubIntegration,
    payload: dict[str, Any],
) -> dict[str, Any]:
    files = await fetch_push_files(settings, integration, payload)
    scan = await scan_repository(settings, ScanRepoRequest(files=files))

    project_id = integration.default_project_id
    if project_id:
        project = await db.get(Project, project_id)
        if project and project.org_id == integration.org_id:
            project.scan_score = scan.overall_score
            project.scan_issues = [issue.model_dump() for issue in scan.issues]
            await db.commit()

    critical = sum(1 for i in scan.issues if i.severity == "critical")
    await post_pr_comment(integration, payload, scan.overall_score, critical)
    return {
        "overallScore": scan.overall_score,
        "issueCount": len(scan.issues),
        "criticalCount": critical,
    }
