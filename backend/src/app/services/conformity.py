"""EU AI Act conformity assessment workflows."""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import ConformityAssessment, Organization, Project, User
from app.services.audit import record_audit
from app.services.framework_packs import build_merged_checklist


async def get_latest_assessment(
    db: AsyncSession, project_id: str
) -> ConformityAssessment | None:
    return await db.scalar(
        select(ConformityAssessment)
        .where(ConformityAssessment.project_id == project_id)
        .order_by(ConformityAssessment.created_at.desc())
        .limit(1)
    )


async def create_assessment(db: AsyncSession, project: Project, user: User) -> ConformityAssessment:
    existing = await get_latest_assessment(db, project.id)
    if existing and existing.status in {"draft", "in_review"}:
        return existing

    org = await db.get(Organization, project.org_id)
    frameworks = (org.active_frameworks if org else None) or ["eu_ai_act"]

    assessment = ConformityAssessment(
        org_id=project.org_id,
        project_id=project.id,
        status="draft",
        checklist=build_merged_checklist(frameworks),
    )
    db.add(assessment)
    await record_audit(
        db,
        org_id=project.org_id,
        user_id=user.id,
        action="conformity_start",
        entity_type="conformity_assessment",
        entity_id=assessment.id,
        summary=f"Started conformity assessment for {project.project_name}",
    )
    await db.flush()
    return assessment


async def update_checklist_step(
    db: AsyncSession,
    assessment: ConformityAssessment,
    step_id: str,
    *,
    completed: bool,
    notes: str | None,
    user: User,
) -> ConformityAssessment:
    if assessment.status not in {"draft", "in_review"}:
        raise ValueError("Assessment is locked")

    updated: list[dict] = []
    found = False
    for step in assessment.checklist:
        item = dict(step)
        if item.get("id") == step_id:
            item["completed"] = completed
            if notes is not None:
                item["notes"] = notes
            if completed:
                item["completedAt"] = datetime.now(UTC).isoformat()
            found = True
        updated.append(item)

    if not found:
        raise ValueError("Checklist step not found")

    assessment.checklist = updated
    assessment.updated_at = datetime.now(UTC)
    await record_audit(
        db,
        org_id=assessment.org_id,
        user_id=user.id,
        action="conformity_update",
        entity_type="conformity_assessment",
        entity_id=assessment.id,
        summary=f"Updated conformity step {step_id}",
    )
    await db.flush()
    return assessment


async def submit_assessment(
    db: AsyncSession, assessment: ConformityAssessment, user: User
) -> ConformityAssessment:
    if assessment.status != "draft":
        raise ValueError("Only draft assessments can be submitted")

    incomplete = [s for s in assessment.checklist if not s.get("completed")]
    if incomplete:
        raise ValueError(f"{len(incomplete)} checklist items remain incomplete")

    assessment.status = "in_review"
    assessment.submitted_by = user.id
    assessment.submitted_at = datetime.now(UTC)
    await record_audit(
        db,
        org_id=assessment.org_id,
        user_id=user.id,
        action="conformity_submit",
        entity_type="conformity_assessment",
        entity_id=assessment.id,
        summary="Conformity assessment submitted for review",
    )
    await db.flush()
    return assessment


async def review_assessment(
    db: AsyncSession,
    assessment: ConformityAssessment,
    reviewer: User,
    *,
    approved: bool,
    notes: str | None,
) -> ConformityAssessment:
    if assessment.status != "in_review":
        raise ValueError("Assessment is not awaiting review")

    assessment.status = "approved" if approved else "rejected"
    assessment.reviewed_by = reviewer.id
    assessment.reviewed_at = datetime.now(UTC)
    assessment.reviewer_notes = notes
    await record_audit(
        db,
        org_id=assessment.org_id,
        user_id=reviewer.id,
        action="conformity_approved" if approved else "conformity_rejected",
        entity_type="conformity_assessment",
        entity_id=assessment.id,
        summary=f"Conformity assessment {'approved' if approved else 'rejected'}",
    )
    await db.flush()
    return assessment
