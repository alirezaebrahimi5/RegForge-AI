"""Authentication routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.core.config import Settings, get_settings
from app.core.ratelimit import enforce_auth_rate_limit
from app.db.session import get_db
from app.schemas.domain import (
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    TokenResponse,
    UserOut,
)
from app.services.audit import record_audit
from app.services.auth import (
    AuthError,
    authenticate_user,
    decode_token,
    issue_user_tokens,
    register_user,
    revoke_refresh_token,
    validate_refresh_token,
)
from app.services.demo import get_demo_user, seed_demo_account

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse)
async def register(
    body: RegisterRequest,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
    _: None = Depends(enforce_auth_rate_limit),
):
    try:
        user = await register_user(
            db,
            email=body.email,
            password=body.password,
            full_name=body.full_name,
            org_name=body.org_name,
        )
    except AuthError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    await record_audit(
        db,
        org_id=user.org_id,
        user_id=user.id,
        action="register",
        entity_type="user",
        entity_id=user.id,
        summary=f"Registered user {user.email}",
    )
    await db.commit()
    return await issue_user_tokens(db, settings, user)


@router.post("/login", response_model=TokenResponse)
async def login(
    body: LoginRequest,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
    _: None = Depends(enforce_auth_rate_limit),
):
    try:
        user = await authenticate_user(db, body.email, body.password)
    except AuthError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    return await issue_user_tokens(db, settings, user)


@router.post("/refresh", response_model=TokenResponse)
async def refresh(
    body: RefreshRequest,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
    _: None = Depends(enforce_auth_rate_limit),
):
    try:
        user = await validate_refresh_token(db, settings, body.refresh_token)
        data = decode_token(settings, body.refresh_token, "refresh")
        await revoke_refresh_token(db, data["jti"])
    except AuthError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    return await issue_user_tokens(db, settings, user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    body: RefreshRequest,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    try:
        data = decode_token(settings, body.refresh_token, "refresh")
        await revoke_refresh_token(db, data["jti"])
    except AuthError:
        pass


@router.get("/demo-info")
async def demo_info(settings: Settings = Depends(get_settings)) -> dict:
    if not settings.demo_enabled:
        return {"available": False}
    return {
        "available": True,
        "email": settings.demo_email,
        "password": settings.demo_password,
        "orgName": "RegForge Demo Org",
        "plan": "pro",
    }


@router.get("/dev-info")
async def dev_info(settings: Settings = Depends(get_settings)) -> dict:
    if not settings.dev_accounts_enabled:
        return {"available": False}
    return {
        "available": True,
        "admin": {
            "email": settings.dev_admin_email,
            "password": settings.dev_admin_password,
            "role": "platform admin",
            "note": "Access /admin panel",
        },
        "mockUser": {
            "email": settings.dev_mock_user_email,
            "password": settings.dev_mock_user_password,
            "role": "engineer",
            "note": "Regular user dashboard for testing impersonation",
        },
    }


@router.post("/demo-login", response_model=TokenResponse)
async def demo_login(
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
    _: None = Depends(enforce_auth_rate_limit),
):
    if not settings.demo_enabled:
        raise HTTPException(status_code=404, detail="Demo account is disabled")

    user = await get_demo_user(db, settings)
    if not user:
        user = await seed_demo_account(db, settings)
    if not user:
        raise HTTPException(status_code=500, detail="Failed to prepare demo account")

    await record_audit(
        db,
        org_id=user.org_id,
        user_id=user.id,
        action="demo_login",
        entity_type="user",
        entity_id=user.id,
        summary="Demo account login",
    )
    await db.commit()
    return await issue_user_tokens(db, settings, user)


@router.get("/me", response_model=UserOut)
async def me(user: CurrentUser, settings: Settings = Depends(get_settings)):
    data = UserOut.model_validate(user).model_dump()
    data["is_platform_admin"] = settings.is_platform_admin_email(user.email)
    return UserOut.model_validate(data)
