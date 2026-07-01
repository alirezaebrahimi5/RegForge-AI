"""Platform admin routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import PlatformAdmin
from app.core.config import Settings, get_settings
from app.core.logging import get_logger, log_event
from app.db.session import get_db
from app.models import Organization, Project, User, UserRole
from app.schemas.admin import (
    AdminAccessOut,
    AdminAuditOut,
    AdminImpersonateOut,
    AdminOrganizationOut,
    AdminOrgPlanUpdate,
    AdminStatsOut,
    AdminUserOut,
    AdminUserRoleUpdate,
)
from app.schemas.domain import UserOut
from app.services.admin import (
    get_platform_stats,
    list_all_organizations,
    list_all_users,
    list_platform_audit,
    update_org_plan,
    update_user_role,
)
from app.services.audit import record_audit
from app.services.auth import get_user_by_id, issue_user_tokens

router = APIRouter(prefix="/admin", tags=["admin"])
logger = get_logger("regforge.admin")

VALID_ROLES = {role.value for role in UserRole}


@router.get("/access", response_model=AdminAccessOut)
async def admin_access(_admin: PlatformAdmin):
    return AdminAccessOut(allowed=True)


@router.get("/stats", response_model=AdminStatsOut)
async def admin_stats(_admin: PlatformAdmin, db: AsyncSession = Depends(get_db)):
    stats = await get_platform_stats(db)
    await db.commit()
    return AdminStatsOut.model_validate(stats)


@router.get("/organizations", response_model=list[AdminOrganizationOut])
async def admin_organizations(_admin: PlatformAdmin, db: AsyncSession = Depends(get_db)):
    orgs = await list_all_organizations(db)
    await db.commit()
    return [AdminOrganizationOut.model_validate(org) for org in orgs]


@router.get("/users", response_model=list[AdminUserOut])
async def admin_users(_admin: PlatformAdmin, db: AsyncSession = Depends(get_db)):
    users = await list_all_users(db)
    return [AdminUserOut.model_validate(user) for user in users]


@router.post("/users/{user_id}/impersonate", response_model=AdminImpersonateOut)
async def admin_impersonate_user(
    user_id: str,
    admin: PlatformAdmin,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    target = await get_user_by_id(db, user_id)
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    if (
        settings.is_platform_admin_email(target.email)
        and target.id != admin.id
    ):
        raise HTTPException(status_code=403, detail="Cannot impersonate another platform admin")

    tokens = await issue_user_tokens(db, settings, target)

    await record_audit(
        db,
        org_id=target.org_id,
        user_id=admin.id,
        action="admin_impersonate",
        entity_type="user",
        entity_id=target.id,
        summary=f"Platform admin opened dashboard as {target.email}",
    )
    await db.commit()

    user_data = UserOut.model_validate(target).model_dump()
    user_data["is_platform_admin"] = settings.is_platform_admin_email(target.email)

    log_event(
        logger,
        "admin impersonated user",
        admin_email=admin.email,
        target_email=target.email,
        target_user_id=target.id,
    )

    return AdminImpersonateOut(
        access_token=tokens.access_token,
        refresh_token=tokens.refresh_token,
        user=UserOut.model_validate(user_data),
    )


@router.patch("/users/{user_id}", response_model=AdminUserOut)
async def admin_update_user_role(
    user_id: str,
    body: AdminUserRoleUpdate,
    admin: PlatformAdmin,
    db: AsyncSession = Depends(get_db),
):
    if body.role not in VALID_ROLES:
        raise HTTPException(status_code=400, detail="Invalid role")

    user = await update_user_role(db, user_id, body.role)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    await record_audit(
        db,
        org_id=user.org_id,
        user_id=admin.id,
        action="admin_user_role",
        entity_type="user",
        entity_id=user.id,
        summary=f"Platform admin set role to {body.role} for {user.email}",
    )
    await db.commit()
    await db.refresh(user)

    org = await db.get(Organization, user.org_id)
    org_name = org.name if org else ""

    log_event(
        logger,
        "admin updated user role",
        user_email=user.email,
        org_id=user.org_id,
        action=body.role,
    )

    return AdminUserOut.model_validate(
        {
            "id": user.id,
            "email": user.email,
            "fullName": user.full_name,
            "role": user.role,
            "orgId": user.org_id,
            "orgName": org_name,
            "createdAt": user.created_at,
        }
    )


@router.patch("/organizations/{org_id}/plan", response_model=AdminOrganizationOut)
async def admin_update_org_plan(
    org_id: str,
    body: AdminOrgPlanUpdate,
    admin: PlatformAdmin,
    db: AsyncSession = Depends(get_db),
):
    sub = await update_org_plan(db, org_id, body.plan_id)
    if not sub:
        raise HTTPException(status_code=404, detail="Organization or plan not found")

    org = await db.get(Organization, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await record_audit(
        db,
        org_id=org_id,
        user_id=admin.id,
        action="admin_plan_change",
        entity_type="subscription",
        entity_id=org_id,
        summary=f"Platform admin set plan to {body.plan_id} for {org.name}",
    )
    await db.commit()

    log_event(
        logger,
        "admin updated org plan",
        org_id=org_id,
        action=body.plan_id,
    )

    user_count = await db.scalar(
        select(func.count()).select_from(User).where(User.org_id == org_id)
    ) or 0
    project_count = await db.scalar(
        select(func.count()).select_from(Project).where(Project.org_id == org_id)
    ) or 0

    return AdminOrganizationOut.model_validate(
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


@router.get("/audit", response_model=list[AdminAuditOut])
async def admin_audit(_admin: PlatformAdmin, db: AsyncSession = Depends(get_db)):
    events = await list_platform_audit(db)
    return [AdminAuditOut.model_validate(event) for event in events]
