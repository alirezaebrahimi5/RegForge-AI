"""Continuous compliance monitoring and drift detection."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import MonitorAlert, MonitorConfig, Project
from app.services.audit import record_audit

DRIFT_WARNING = 10
DRIFT_CRITICAL = 20


def default_checklist() -> list[dict]:
    return [
        {
            "id": "art-9",
            "article": "Article 9",
            "title": "Risk management system documented and maintained",
            "completed": False,
            "notes": "",
        },
        {
            "id": "art-10",
            "article": "Article 10",
            "title": "Data governance practices for training and inference data",
            "completed": False,
            "notes": "",
        },
        {
            "id": "art-11",
            "article": "Article 11",
            "title": "Annex IV technical documentation complete",
            "completed": False,
            "notes": "",
        },
        {
            "id": "art-12",
            "article": "Article 12",
            "title": "Automatic event logging enabled",
            "completed": False,
            "notes": "",
        },
        {
            "id": "art-13",
            "article": "Article 13",
            "title": "Transparency information provided to deployers/users",
            "completed": False,
            "notes": "",
        },
        {
            "id": "art-14",
            "article": "Article 14",
            "title": "Human oversight measures implemented",
            "completed": False,
            "notes": "",
        },
        {
            "id": "art-15",
            "article": "Article 15",
            "title": "Accuracy, robustness, and cybersecurity validated",
            "completed": False,
            "notes": "",
        },
        {
            "id": "conformity",
            "article": "Annex VI",
            "title": "Conformity assessment procedure initiated",
            "completed": False,
            "notes": "",
        },
    ]


async def get_or_create_monitor(
    db: AsyncSession, project: Project, *, enabled: bool = True, interval_hours: int = 24
) -> MonitorConfig:
    config = await db.scalar(
        select(MonitorConfig).where(MonitorConfig.project_id == project.id)
    )
    if config:
        return config

    now = datetime.now(UTC)
    config = MonitorConfig(
        project_id=project.id,
        org_id=project.org_id,
        enabled=enabled,
        interval_hours=interval_hours,
        baseline_risk_score=project.risk_score,
        baseline_scan_score=project.scan_score,
        next_run_at=now + timedelta(hours=interval_hours),
    )
    db.add(config)
    await db.flush()
    return config


def _severity_for_delta(delta: int, *, inverted: bool = False) -> str | None:
    """Return severity if drift exceeds thresholds."""
    value = abs(delta)
    if inverted:
        # For scan scores, a drop is bad — delta is (current - baseline)
        if delta <= -DRIFT_CRITICAL:
            return "critical"
        if delta <= -DRIFT_WARNING:
            return "warning"
        return None
    if value >= DRIFT_CRITICAL:
        return "critical"
    if value >= DRIFT_WARNING:
        return "warning"
    return None


async def run_monitor_check(
    db: AsyncSession,
    config: MonitorConfig,
    project: Project,
    *,
    user_id: str | None = None,
    source: str = "scheduled",
) -> list[MonitorAlert]:
    alerts: list[MonitorAlert] = []
    now = datetime.now(UTC)

    if config.baseline_risk_score is not None and project.risk_score is not None:
        delta = project.risk_score - config.baseline_risk_score
        severity = _severity_for_delta(delta)
        if severity:
            alert = MonitorAlert(
                org_id=project.org_id,
                project_id=project.id,
                severity=severity,
                alert_type="risk_drift",
                message=(
                    f"Risk score drift detected for {project.project_name}: "
                    f"{config.baseline_risk_score} → {project.risk_score} ({source})"
                ),
                metrics={
                    "baselineRiskScore": config.baseline_risk_score,
                    "currentRiskScore": project.risk_score,
                    "delta": delta,
                },
            )
            db.add(alert)
            alerts.append(alert)

    if config.baseline_scan_score is not None and project.scan_score is not None:
        delta = project.scan_score - config.baseline_scan_score
        severity = _severity_for_delta(delta, inverted=True)
        if severity:
            alert = MonitorAlert(
                org_id=project.org_id,
                project_id=project.id,
                severity=severity,
                alert_type="scan_drift",
                message=(
                    f"Compliance scan score dropped for {project.project_name}: "
                    f"{config.baseline_scan_score} → {project.scan_score} ({source})"
                ),
                metrics={
                    "baselineScanScore": config.baseline_scan_score,
                    "currentScanScore": project.scan_score,
                    "delta": delta,
                },
            )
            db.add(alert)
            alerts.append(alert)

    config.last_run_at = now
    config.next_run_at = now + timedelta(hours=config.interval_hours)
    await db.flush()

    if alerts:
        await record_audit(
            db,
            org_id=project.org_id,
            user_id=user_id,
            action="monitor_alert",
            entity_type="project",
            entity_id=project.id,
            summary=f"{len(alerts)} monitoring alert(s) for {project.project_name}",
            payload={"alertTypes": [a.alert_type for a in alerts]},
        )
    return alerts


async def run_due_monitors(db: AsyncSession) -> int:
    now = datetime.now(UTC)
    configs = await db.scalars(
        select(MonitorConfig).where(
            MonitorConfig.enabled.is_(True),
            MonitorConfig.next_run_at.is_not(None),
            MonitorConfig.next_run_at <= now,
        )
    )
    count = 0
    for config in configs.all():
        project = await db.get(Project, config.project_id)
        if not project:
            continue
        await run_monitor_check(db, config, project, source="scheduled")
        count += 1
    if count:
        await db.commit()
    return count
