"""Auth dependencies supporting JWT users and org API keys."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, Header, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.models import ApiKey, User, UserRole
from app.services.api_keys import authenticate_api_key
from app.services.auth import AuthError, decode_token, get_user_by_id

security = HTTPBearer(auto_error=False)


@dataclass
class AuthContext:
    org_id: str
    user: User | None = None
    api_key: ApiKey | None = None

    @property
    def is_api_key(self) -> bool:
        return self.api_key is not None

    def require_scope(self, scope: str) -> None:
        if not self.api_key:
            return
        if scope not in self.api_key.scopes and "compliance:write" not in self.api_key.scopes:
            raise HTTPException(status_code=403, detail=f"Missing scope: {scope}")


async def get_auth_context(
    db: Annotated[AsyncSession, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(security)],
    x_api_key: Annotated[str | None, Header(alias="X-API-Key")] = None,
) -> AuthContext:
    if x_api_key:
        key = await authenticate_api_key(db, x_api_key)
        if not key:
            raise HTTPException(status_code=401, detail="Invalid API key")
        await db.commit()
        return AuthContext(org_id=key.org_id, api_key=key)

    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")

    try:
        payload = decode_token(settings, credentials.credentials, "access")
    except AuthError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc

    user = await get_user_by_id(db, payload["sub"])
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return AuthContext(org_id=user.org_id, user=user)


async def get_current_user(ctx: Annotated[AuthContext, Depends(get_auth_context)]) -> User:
    if not ctx.user:
        raise HTTPException(status_code=401, detail="User login required")
    return ctx.user


def require_roles(*roles: UserRole):
    allowed = {role.value for role in roles}

    async def _checker(user: Annotated[User, Depends(get_current_user)]) -> User:
        if user.role not in allowed:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user

    return _checker


async def get_optional_auth_context(
    db: Annotated[AsyncSession, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(security)],
    x_api_key: Annotated[str | None, Header(alias="X-API-Key")] = None,
) -> AuthContext | None:
    if x_api_key:
        key = await authenticate_api_key(db, x_api_key)
        if not key:
            raise HTTPException(status_code=401, detail="Invalid API key")
        await db.commit()
        return AuthContext(org_id=key.org_id, api_key=key)

    if not credentials:
        return None

    try:
        payload = decode_token(settings, credentials.credentials, "access")
    except AuthError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc

    user = await get_user_by_id(db, payload["sub"])
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return AuthContext(org_id=user.org_id, user=user)


AuthCtx = Annotated[AuthContext, Depends(get_auth_context)]
OptionalAuthCtx = Annotated[AuthContext | None, Depends(get_optional_auth_context)]
CurrentUser = Annotated[User, Depends(get_current_user)]
AdminUser = Annotated[User, Depends(require_roles(UserRole.ADMIN))]
ComplianceUser = Annotated[
    User, Depends(require_roles(UserRole.ADMIN, UserRole.COMPLIANCE_OFFICER))
]


async def require_platform_admin(
    user: Annotated[User, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> User:
    if not settings.is_platform_admin_email(user.email):
        raise HTTPException(status_code=403, detail="Platform admin access required")
    return user


PlatformAdmin = Annotated[User, Depends(require_platform_admin)]
