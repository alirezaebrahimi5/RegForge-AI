"""Monitoring agent routes."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import ComplianceUser, CurrentUser
from app.db.session import get_db
from app.models import MonitorAlert, MonitorConfig, Project
from app.schemas.m3 import MonitorAlertOut, MonitorConfigOut, MonitorConfigUpdate
from app.services.billing import PlanLimitError, require_org_feature
from app.services.monitoring import get_or_create_monitor, run_monitor_check

router = APIRouter(prefix="/monitoring", tags=["monitoring"])


async def _get_org_project(db: AsyncSession, org_id: str, project_id: str) -> Project:
    project = await db.get(Project, project_id)
    if not project or project.org_id != org_id:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("/alerts", response_model=list[MonitorAlertOut])
async def list_alerts(
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
    unacknowledged_only: bool = False,
):
    query = select(MonitorAlert).where(MonitorAlert.org_id == user.org_id)
    if unacknowledged_only:
        query = query.where(MonitorAlert.acknowledged.is_(False))
    result = await db.scalars(query.order_by(MonitorAlert.created_at.desc()).limit(100))
    return [MonitorAlertOut.model_validate(a) for a in result.all()]


@router.post("/alerts/{alert_id}/acknowledge", response_model=MonitorAlertOut)
async def acknowledge_alert(
    alert_id: str,
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    alert = await db.get(MonitorAlert, alert_id)
    if not alert or alert.org_id != user.org_id:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.acknowledged = True
    await db.commit()
    await db.refresh(alert)
    return MonitorAlertOut.model_validate(alert)


@router.get("/projects/{project_id}", response_model=MonitorConfigOut)
async def get_monitor_config(
    project_id: str,
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    project = await _get_org_project(db, user.org_id, project_id)
    config = await get_or_create_monitor(db, project, enabled=False)
    await db.commit()
    await db.refresh(config)
    return MonitorConfigOut.model_validate(config)


@router.put("/projects/{project_id}", response_model=MonitorConfigOut)
async def update_monitor_config(
    project_id: str,
    body: MonitorConfigUpdate,
    user: ComplianceUser,
    db: AsyncSession = Depends(get_db),
):
    if body.enabled:
        try:
            await require_org_feature(db, user.org_id, "monitoring")
        except PlanLimitError as exc:
            raise HTTPException(status_code=402, detail=str(exc)) from exc

    project = await _get_org_project(db, user.org_id, project_id)
    config = await get_or_create_monitor(
        db, project, enabled=body.enabled, interval_hours=body.interval_hours
    )
    config.enabled = body.enabled
    config.interval_hours = body.interval_hours
    if body.reset_baseline or config.baseline_risk_score is None:
        config.baseline_risk_score = project.risk_score
        config.baseline_scan_score = project.scan_score
    config.next_run_at = datetime.now(UTC) + timedelta(hours=config.interval_hours)
    await db.commit()
    await db.refresh(config)
    return MonitorConfigOut.model_validate(config)


@router.post("/projects/{project_id}/check", response_model=list[MonitorAlertOut])
async def trigger_monitor_check(
    project_id: str,
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    try:
        await require_org_feature(db, user.org_id, "monitoring")
    except PlanLimitError as exc:
        raise HTTPException(status_code=402, detail=str(exc)) from exc

    project = await _get_org_project(db, user.org_id, project_id)
    config = await db.scalar(
        select(MonitorConfig).where(MonitorConfig.project_id == project.id)
    )
    if not config:
        raise HTTPException(status_code=404, detail="Monitoring not configured for project")
    alerts = await run_monitor_check(db, config, project, user_id=user.id, source="manual")
    await db.commit()
    return [MonitorAlertOut.model_validate(a) for a in alerts]
