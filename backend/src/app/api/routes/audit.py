"""Audit vault routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import ComplianceUser
from app.db.session import get_db
from app.models import Organization, Project
from app.schemas.domain import AuditEventOut, OrgSettingsOut, OrgSettingsUpdate
from app.services.audit import list_audit_events, record_audit
from app.services.audit_export import build_audit_markdown, build_audit_pdf
from app.services.billing import PlanLimitError, get_plan_for_org, require_org_feature
from app.services.framework_packs import filter_frameworks_for_plan

router = APIRouter(tags=["audit"])


@router.get("/audit", response_model=list[AuditEventOut])
async def get_audit_log(
    user: ComplianceUser,
    db: AsyncSession = Depends(get_db),
    limit: int = Query(default=100, le=500),
):
    events = await list_audit_events(db, user.org_id, limit=limit)
    return [AuditEventOut.model_validate(event) for event in events]


@router.get("/audit/export")
async def export_audit(
    user: ComplianceUser,
    db: AsyncSession = Depends(get_db),
    format: str = Query(default="markdown", pattern="^(markdown|pdf)$"),
):
    org = await db.get(Organization, user.org_id)
    events = await list_audit_events(db, user.org_id, limit=500)
    projects = list(
        (
            await db.scalars(select(Project).where(Project.org_id == user.org_id))
        ).all()
    )
    markdown = build_audit_markdown(org, events, projects)

    await record_audit(
        db,
        org_id=user.org_id,
        user_id=user.id,
        action="export_audit",
        entity_type="organization",
        entity_id=user.org_id,
        summary=f"Exported audit bundle as {format}",
    )
    await db.commit()

    if format == "pdf":
        try:
            await require_org_feature(db, user.org_id, "audit_export_pdf")
        except PlanLimitError as exc:
            raise HTTPException(status_code=402, detail=str(exc)) from exc
        pdf_bytes = build_audit_pdf(markdown)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=regforge-audit.pdf"},
        )

    return Response(
        content=markdown,
        media_type="text/markdown",
        headers={"Content-Disposition": "attachment; filename=regforge-audit.md"},
    )


@router.get("/org/settings", response_model=OrgSettingsOut)
async def get_org_settings(user: ComplianceUser, db: AsyncSession = Depends(get_db)):
    org = await db.get(Organization, user.org_id)
    return OrgSettingsOut.model_validate(org)


@router.patch("/org/settings", response_model=OrgSettingsOut)
async def update_org_settings(
    body: OrgSettingsUpdate,
    user: ComplianceUser,
    db: AsyncSession = Depends(get_db),
):
    org = await db.get(Organization, user.org_id)
    if body.zero_retention is not None:
        org.zero_retention = body.zero_retention
    if body.active_frameworks is not None:
        plan = await get_plan_for_org(db, user.org_id)
        filtered = filter_frameworks_for_plan(body.active_frameworks, plan["frameworks"])
        if not filtered:
            raise HTTPException(
                status_code=400,
                detail="Select at least one framework included in your plan",
            )
        org.active_frameworks = filtered
    await db.commit()
    await db.refresh(org)
    return OrgSettingsOut.model_validate(org)
