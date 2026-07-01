"""GitHub integration routes."""

from __future__ import annotations

import json

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, status
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import ComplianceUser, CurrentUser
from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.schemas.domain import GitHubConnectRequest, GitHubStatusOut
from app.schemas.m3 import GitHubOAuthStartOut
from app.services.audit import record_audit
from app.services.github import (
    connect_github,
    disconnect_github,
    get_github_integration,
    handle_push_webhook,
    verify_webhook_signature,
)
from app.services.github_oauth import (
    GitHubOAuthError,
    build_authorize_url,
    build_oauth_state,
    exchange_code,
    fetch_github_user,
    parse_oauth_state,
)

router = APIRouter(prefix="/integrations/github", tags=["github"])


def _status_out(integration, settings: Settings) -> GitHubStatusOut:
    webhook_url = f"{settings.public_base_url}/api/integrations/github/webhook"
    if not integration:
        return GitHubStatusOut(
            connected=False,
            webhook_url=webhook_url,
            oauth_configured=settings.github_oauth_configured,
        )
    return GitHubStatusOut(
        connected=True,
        repo_full_name=integration.repo_full_name,
        default_project_id=integration.default_project_id,
        webhook_url=webhook_url,
        auth_method=integration.auth_method,
        github_login=integration.github_login,
        oauth_configured=settings.github_oauth_configured,
    )


@router.get("", response_model=GitHubStatusOut)
async def github_status(
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    integration = await get_github_integration(db, user.org_id)
    return _status_out(integration, settings)


@router.get("/oauth/start", response_model=GitHubOAuthStartOut)
async def github_oauth_start(
    user: ComplianceUser,
    settings: Settings = Depends(get_settings),
    repo_full_name: str = Query(alias="repoFullName"),
    default_project_id: str | None = Query(default=None, alias="defaultProjectId"),
):
    if not settings.github_oauth_configured:
        return GitHubOAuthStartOut(
            authorize_url=None,
            oauth_configured=False,
            mock_available=settings.mock_integrations_enabled,
        )

    state = build_oauth_state(
        settings,
        org_id=user.org_id,
        user_id=user.id,
        repo_full_name=repo_full_name,
        default_project_id=default_project_id,
    )
    return GitHubOAuthStartOut(
        authorize_url=build_authorize_url(settings, state),
        oauth_configured=True,
        mock_available=settings.mock_integrations_enabled,
    )


@router.get("/oauth/callback")
async def github_oauth_callback(
    code: str,
    state: str,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    frontend = settings.frontend_base_url.rstrip("/")
    try:
        payload = parse_oauth_state(settings, state)
        token_data = await exchange_code(settings, code)
        access_token = token_data["access_token"]
        github_login = await fetch_github_user(access_token)

        integration = await connect_github(
            db,
            org_id=payload["org_id"],
            repo_full_name=payload["repo"],
            access_token=access_token,
            webhook_secret=settings.github_webhook_secret,
            default_project_id=payload.get("project_id"),
            auth_method="oauth",
            github_login=github_login,
        )
        await record_audit(
            db,
            org_id=payload["org_id"],
            user_id=payload.get("user_id"),
            action="github_oauth_connect",
            entity_type="integration",
            entity_id=integration.id,
            summary=f"GitHub OAuth connected for {integration.repo_full_name}",
        )
        await db.commit()
        return RedirectResponse(f"{frontend}/settings?github=connected")
    except GitHubOAuthError as exc:
        return RedirectResponse(f"{frontend}/settings?github=error&message={exc}")


@router.post("/connect", response_model=GitHubStatusOut)
async def github_connect(
    body: GitHubConnectRequest,
    user: ComplianceUser,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    token = body.access_token
    auth_method = "pat"
    if body.mock or not token:
        if not settings.mock_integrations_enabled:
            raise HTTPException(
                status_code=400,
                detail="Mock GitHub connect is disabled in production",
            )
        token = f"mock-{user.org_id}"
        auth_method = "mock"

    integration = await connect_github(
        db,
        org_id=user.org_id,
        repo_full_name=body.repo_full_name,
        access_token=token,
        webhook_secret=body.webhook_secret or settings.github_webhook_secret,
        default_project_id=body.default_project_id,
        auth_method=auth_method,
    )
    await record_audit(
        db,
        org_id=user.org_id,
        user_id=user.id,
        action="github_connect",
        entity_type="integration",
        entity_id=integration.id,
        summary=f"Connected GitHub repo {integration.repo_full_name}",
    )
    await db.commit()
    return _status_out(integration, settings)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def github_disconnect(user: ComplianceUser, db: AsyncSession = Depends(get_db)):
    await disconnect_github(db, user.org_id)
    await record_audit(
        db,
        org_id=user.org_id,
        user_id=user.id,
        action="github_disconnect",
        entity_type="integration",
        entity_id=None,
        summary="Disconnected GitHub integration",
    )
    await db.commit()


@router.post("/webhook")
async def github_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
    x_hub_signature_256: str | None = Header(default=None),
    x_github_event: str | None = Header(default=None),
):
    body = await request.body()
    payload = json.loads(body.decode() or "{}")

    repo_name = payload.get("repository", {}).get("full_name")
    if not repo_name:
        raise HTTPException(status_code=400, detail="Missing repository")

    from sqlalchemy import select

    from app.models import GitHubIntegration

    integration = await db.scalar(
        select(GitHubIntegration).where(GitHubIntegration.repo_full_name == repo_name)
    )
    if not integration:
        raise HTTPException(status_code=404, detail="Integration not found for repository")

    secret = integration.webhook_secret or settings.github_webhook_secret
    if secret and not verify_webhook_signature(secret, body, x_hub_signature_256):
        raise HTTPException(status_code=401, detail="Invalid webhook signature")

    if x_github_event not in {"push", "pull_request"}:
        return {"status": "ignored", "event": x_github_event}

    result = await handle_push_webhook(db, settings, integration, payload)
    await record_audit(
        db,
        org_id=integration.org_id,
        user_id=None,
        action="github_scan",
        entity_type="integration",
        entity_id=integration.id,
        summary=f"GitHub {x_github_event} scan for {repo_name}",
        payload=result,
    )
    await db.commit()
    return {"status": "ok", **result}
