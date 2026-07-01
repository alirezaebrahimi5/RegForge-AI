"""Auth and JWT helpers."""

from __future__ import annotations

import secrets
import uuid
from datetime import UTC, datetime, timedelta

import bcrypt
import jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.models import Organization, RefreshToken, Subscription, User, UserRole
from app.schemas.domain import TokenResponse


class AuthError(Exception):
    pass


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode(), password_hash.encode())


def create_access_token(settings: Settings, user: User) -> str:
    now = datetime.now(UTC)
    payload = {
        "sub": user.id,
        "org_id": user.org_id,
        "role": user.role,
        "type": "access",
        "exp": now + timedelta(minutes=settings.access_token_minutes),
        "iat": now,
    }
    return jwt.encode(payload, settings.secret_key, algorithm="HS256")


def create_refresh_token(settings: Settings, user: User) -> tuple[str, str, datetime]:
    jti = secrets.token_urlsafe(32)
    now = datetime.now(UTC)
    expires = now + timedelta(days=settings.refresh_token_days)
    payload = {
        "sub": user.id,
        "jti": jti,
        "type": "refresh",
        "exp": expires,
        "iat": now,
    }
    token = jwt.encode(payload, settings.secret_key, algorithm="HS256")
    return token, jti, expires


def decode_token(settings: Settings, token: str, expected_type: str) -> dict:
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
    except jwt.PyJWTError as exc:
        raise AuthError("Invalid token") from exc
    if payload.get("type") != expected_type:
        raise AuthError("Invalid token type")
    return payload


async def register_user(
    db: AsyncSession,
    *,
    email: str,
    password: str,
    full_name: str,
    org_name: str,
) -> User:
    existing = await db.scalar(select(User).where(User.email == email.lower()))
    if existing:
        raise AuthError("Email already registered")

    org = Organization(name=org_name, active_frameworks=["eu_ai_act"])
    db.add(org)
    await db.flush()

    user = User(
        org_id=org.id,
        email=email.lower(),
        password_hash=hash_password(password),
        full_name=full_name,
        role=UserRole.ADMIN.value,
    )
    db.add(user)
    db.add(Subscription(org_id=org.id, plan_id="free", status="active"))
    await db.commit()
    await db.refresh(user)
    return user


async def authenticate_user(db: AsyncSession, email: str, password: str) -> User:
    user = await db.scalar(select(User).where(User.email == email.lower()))
    if not user or not verify_password(password, user.password_hash):
        raise AuthError("Invalid email or password")
    return user


async def store_refresh_token(
    db: AsyncSession, user_id: str, jti: str, expires_at: datetime
) -> None:
    db.add(RefreshToken(user_id=user_id, jti=jti, expires_at=expires_at))
    await db.commit()


async def revoke_refresh_token(db: AsyncSession, jti: str) -> None:
    token = await db.scalar(select(RefreshToken).where(RefreshToken.jti == jti))
    if token:
        token.revoked = True
        await db.commit()


async def validate_refresh_token(db: AsyncSession, settings: Settings, token: str) -> User:
    payload = decode_token(settings, token, "refresh")
    jti = payload.get("jti")
    user_id = payload.get("sub")
    if not jti or not user_id:
        raise AuthError("Invalid refresh token")

    stored = await db.scalar(select(RefreshToken).where(RefreshToken.jti == jti))
    if not stored or stored.revoked or stored.user_id != user_id:
        raise AuthError("Refresh token revoked or unknown")

    user = await db.get(User, user_id)
    if not user:
        raise AuthError("User not found")
    return user


async def get_user_by_id(db: AsyncSession, user_id: str) -> User | None:
    return await db.get(User, user_id)


async def issue_user_tokens(db: AsyncSession, settings: Settings, user: User) -> TokenResponse:
    access = create_access_token(settings, user)
    refresh, jti, expires = create_refresh_token(settings, user)
    await store_refresh_token(db, user.id, jti, expires)
    return TokenResponse(access_token=access, refresh_token=refresh)


def new_id() -> str:
    return str(uuid.uuid4())
