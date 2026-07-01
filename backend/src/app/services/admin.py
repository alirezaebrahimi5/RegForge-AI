"""Platform-wide admin operations."""

from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import (
    AuditEvent,
    MonitorAlert,
    Organization,
    OrgUsage,
    Project,
    Subscription,
    User,
)
from app.services.billing import PLANS, current_month_key, get_or_create_subscription


async def get_platform_stats(db: AsyncSession) -> dict:
    month = current_month_key()
    orgs = await db.scalar(select(func.count()).select_from(Organization)) or 0
    users = await db.scalar(select(func.count()).select_from(User)) or 0
    projects = await db.scalar(select(func.count()).select_from(Project)) or 0
    alerts = await db.scalar(select(func.count()).select_from(MonitorAlert)) or 0

    plan_rows = await db.execute(
        select(Subscription.plan_id, func.count())
        .group_by(Subscription.plan_id)
    )
    subscriptions_by_plan = {row[0]: row[1] for row in plan_rows.all()}

    usage_row = await db.execute(
        select(
            func.coalesce(func.sum(OrgUsage.api_calls), 0),
            func.coalesce(func.sum(OrgUsage.scans), 0),
        ).where(OrgUsage.month_key == month)
    )
    api_calls, scans = usage_row.one()

    return {
        "organizations": orgs,
        "users": users,
        "projects": projects,
        "subscriptions_by_plan": subscriptions_by_plan,
        "api_calls_this_month": int(api_calls),
        "scans_this_month": int(scans),
        "monitor_alerts": alerts,
    }


async def list_all_organizations(db: AsyncSession, *, limit: int = 100) -> list[dict]:
    orgs = await db.scalars(
        select(Organization).order_by(Organization.created_at.desc()).limit(limit)
    )
    results: list[dict] = []
    for org in orgs.all():
        sub = await get_or_create_subscription(db, org.id)
        user_count = await db.scalar(
            select(func.count()).select_from(User).where(User.org_id == org.id)
        ) or 0
        project_count = await db.scalar(
            select(func.count()).select_from(Project).where(Project.org_id == org.id)
        ) or 0
        results.append(
            {
                "id": org.id,
                "name": org.name,
                "planId": sub.plan_id,
                "planStatus": sub.status,
                "userCount": user_count,
                "projectCount": project_count,
                "createdAt": org.created_at,
            }
        )
    return results


async def list_all_users(db: AsyncSession, *, limit: int = 200) -> list[dict]:
    rows = await db.scalars(
        select(User)
        .options(selectinload(User.organization))
        .order_by(User.created_at.desc())
        .limit(limit)
    )
    return [
        {
            "id": user.id,
            "email": user.email,
            "fullName": user.full_name,
            "role": user.role,
            "orgId": user.org_id,
            "orgName": user.organization.name if user.organization else "",
            "createdAt": user.created_at,
        }
        for user in rows.all()
    ]


async def update_user_role(db: AsyncSession, user_id: str, role: str) -> User | None:
    user = await db.get(User, user_id)
    if not user:
        return None
    user.role = role
    await db.flush()
    return user


async def update_org_plan(db: AsyncSession, org_id: str, plan_id: str) -> Subscription | None:
    if plan_id not in PLANS:
        return None
    org = await db.get(Organization, org_id)
    if not org:
        return None
    sub = await get_or_create_subscription(db, org_id)
    sub.plan_id = plan_id
    sub.status = "active"
    await db.flush()
    return sub


async def list_platform_audit(db: AsyncSession, *, limit: int = 100) -> list[dict]:
    events = await db.scalars(
        select(AuditEvent)
        .options(selectinload(AuditEvent.organization))
        .order_by(AuditEvent.created_at.desc())
        .limit(limit)
    )
    return [
        {
            "id": event.id,
            "orgId": event.org_id,
            "orgName": event.organization.name if event.organization else "",
            "userId": event.user_id,
            "action": event.action,
            "entityType": event.entity_type,
            "summary": event.summary,
            "createdAt": event.created_at,
        }
        for event in events.all()
    ]
