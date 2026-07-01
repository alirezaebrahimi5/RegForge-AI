"""Org-scoped API keys for CI/CD integrations."""

from __future__ import annotations

import secrets
from dataclasses import dataclass
from datetime import UTC, datetime

import bcrypt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import ApiKey

DEFAULT_SCOPES = ["compliance:read", "compliance:write"]


@dataclass
class CreatedApiKey:
    record: ApiKey
    secret: str


def hash_api_key(raw_key: str) -> str:
    return bcrypt.hashpw(raw_key.encode(), bcrypt.gensalt()).decode()


def verify_api_key(raw_key: str, key_hash: str) -> bool:
    return bcrypt.checkpw(raw_key.encode(), key_hash.encode())


def generate_api_key() -> tuple[str, str, str]:
    """Return (full_key, prefix, hash)."""
    token = secrets.token_urlsafe(24)
    full_key = f"rf_live_{token}"
    prefix = full_key[:16]
    return full_key, prefix, hash_api_key(full_key)


async def create_api_key(
    db: AsyncSession,
    *,
    org_id: str,
    name: str,
    scopes: list[str] | None = None,
) -> CreatedApiKey:
    full_key, prefix, key_hash = generate_api_key()
    record = ApiKey(
        org_id=org_id,
        name=name,
        key_prefix=prefix,
        key_hash=key_hash,
        scopes=scopes or DEFAULT_SCOPES,
    )
    db.add(record)
    await db.flush()
    return CreatedApiKey(record=record, secret=full_key)


async def authenticate_api_key(db: AsyncSession, raw_key: str) -> ApiKey | None:
    if not raw_key.startswith("rf_live_"):
        return None
    prefix = raw_key[:16]
    candidates = await db.scalars(
        select(ApiKey).where(ApiKey.key_prefix == prefix, ApiKey.revoked.is_(False))
    )
    for candidate in candidates.all():
        if verify_api_key(raw_key, candidate.key_hash):
            candidate.last_used_at = datetime.now(UTC)
            await db.flush()
            return candidate
    return None


async def revoke_api_key(db: AsyncSession, org_id: str, key_id: str) -> bool:
    key = await db.get(ApiKey, key_id)
    if not key or key.org_id != org_id:
        return False
    key.revoked = True
    await db.flush()
    return True


async def list_api_keys(db: AsyncSession, org_id: str) -> list[ApiKey]:
    result = await db.scalars(
        select(ApiKey)
        .where(ApiKey.org_id == org_id, ApiKey.revoked.is_(False))
        .order_by(ApiKey.created_at.desc())
    )
    return list(result.all())
