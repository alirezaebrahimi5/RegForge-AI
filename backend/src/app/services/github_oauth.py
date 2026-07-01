"""GitHub OAuth flow."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from urllib.parse import urlencode

import httpx
import jwt

from app.core.config import Settings

OAUTH_AUTHORIZE = "https://github.com/login/oauth/authorize"
OAUTH_TOKEN = "https://github.com/login/oauth/access_token"
GITHUB_API = "https://api.github.com"


class GitHubOAuthError(Exception):
    pass


def build_oauth_state(
    settings: Settings,
    *,
    org_id: str,
    user_id: str,
    repo_full_name: str,
    default_project_id: str | None,
) -> str:
    payload = {
        "org_id": org_id,
        "user_id": user_id,
        "repo": repo_full_name,
        "project_id": default_project_id,
        "exp": datetime.now(UTC) + timedelta(minutes=15),
    }
    return jwt.encode(payload, settings.secret_key, algorithm="HS256")


def parse_oauth_state(settings: Settings, state: str) -> dict:
    try:
        return jwt.decode(state, settings.secret_key, algorithms=["HS256"])
    except jwt.PyJWTError as exc:
        raise GitHubOAuthError("Invalid OAuth state") from exc


def build_authorize_url(settings: Settings, state: str) -> str:
    if not settings.github_oauth_configured:
        raise GitHubOAuthError("GitHub OAuth is not configured")
    params = urlencode(
        {
            "client_id": settings.github_client_id,
            "redirect_uri": settings.github_redirect_uri,
            "scope": "repo read:user",
            "state": state,
        }
    )
    return f"{OAUTH_AUTHORIZE}?{params}"


async def exchange_code(settings: Settings, code: str) -> dict:
    if not settings.github_oauth_configured:
        raise GitHubOAuthError("GitHub OAuth is not configured")

    async with httpx.AsyncClient(timeout=30) as client:
        res = await client.post(
            OAUTH_TOKEN,
            headers={"Accept": "application/json"},
            data={
                "client_id": settings.github_client_id,
                "client_secret": settings.github_client_secret,
                "code": code,
                "redirect_uri": settings.github_redirect_uri,
            },
        )
        if res.status_code >= 400:
            raise GitHubOAuthError(res.text[:200])
        data = res.json()
        if "error" in data:
            raise GitHubOAuthError(str(data.get("error_description", data["error"])))
        return data


async def fetch_github_user(access_token: str) -> str:
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Accept": "application/vnd.github+json",
    }
    async with httpx.AsyncClient(timeout=30) as client:
        res = await client.get(f"{GITHUB_API}/user", headers=headers)
        if res.status_code >= 400:
            return "unknown"
        return res.json().get("login", "unknown")
