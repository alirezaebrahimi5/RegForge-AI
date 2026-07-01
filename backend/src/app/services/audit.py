"""Append-only audit log helpers."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import AuditEvent


async def record_audit(
    db: AsyncSession,
    *,
    org_id: str,
    user_id: str | None,
    action: str,
    entity_type: str,
    entity_id: str | None,
    summary: str,
    payload: dict | None = None,
) -> AuditEvent:
    event = AuditEvent(
        org_id=org_id,
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        summary=summary,
        payload=payload,
    )
    db.add(event)
    await db.flush()
    return event


async def list_audit_events(
    db: AsyncSession, org_id: str, *, limit: int = 100
) -> list[AuditEvent]:
    result = await db.scalars(
        select(AuditEvent)
        .where(AuditEvent.org_id == org_id)
        .order_by(AuditEvent.created_at.desc())
        .limit(limit)
    )
    return list(result.all())
