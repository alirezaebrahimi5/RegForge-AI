"""Conformity assessment workflow routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import ComplianceUser, CurrentUser
from app.db.session import get_db
from app.models import ConformityAssessment, Project
from app.schemas.m3 import (
    ChecklistStepOut,
    ChecklistStepUpdate,
    ConformityAssessmentOut,
    ConformityReviewRequest,
)
from app.services.conformity import (
    create_assessment,
    get_latest_assessment,
    review_assessment,
    submit_assessment,
    update_checklist_step,
)

router = APIRouter(prefix="/conformity", tags=["conformity"])


def _to_out(assessment: ConformityAssessment) -> ConformityAssessmentOut:
    return ConformityAssessmentOut(
        id=assessment.id,
        project_id=assessment.project_id,
        status=assessment.status,
        checklist=[ChecklistStepOut.model_validate(step) for step in assessment.checklist],
        reviewer_notes=assessment.reviewer_notes,
        submitted_at=assessment.submitted_at,
        reviewed_at=assessment.reviewed_at,
        created_at=assessment.created_at,
    )


async def _get_org_project(db: AsyncSession, org_id: str, project_id: str) -> Project:
    project = await db.get(Project, project_id)
    if not project or project.org_id != org_id:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("/projects/{project_id}", response_model=ConformityAssessmentOut | None)
async def get_conformity(
    project_id: str,
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    await _get_org_project(db, user.org_id, project_id)
    assessment = await get_latest_assessment(db, project_id)
    if not assessment:
        return None
    return _to_out(assessment)


@router.post("/projects/{project_id}", response_model=ConformityAssessmentOut)
async def start_conformity(
    project_id: str,
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    project = await _get_org_project(db, user.org_id, project_id)
    assessment = await create_assessment(db, project, user)
    await db.commit()
    await db.refresh(assessment)
    return _to_out(assessment)


@router.patch("/{assessment_id}/steps/{step_id}", response_model=ConformityAssessmentOut)
async def update_step(
    assessment_id: str,
    step_id: str,
    body: ChecklistStepUpdate,
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    assessment = await db.get(ConformityAssessment, assessment_id)
    if not assessment or assessment.org_id != user.org_id:
        raise HTTPException(status_code=404, detail="Assessment not found")
    try:
        updated = await update_checklist_step(
            db,
            assessment,
            step_id,
            completed=body.completed,
            notes=body.notes,
            user=user,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    await db.commit()
    await db.refresh(updated)
    return _to_out(updated)


@router.post("/{assessment_id}/submit", response_model=ConformityAssessmentOut)
async def submit(
    assessment_id: str,
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    assessment = await db.get(ConformityAssessment, assessment_id)
    if not assessment or assessment.org_id != user.org_id:
        raise HTTPException(status_code=404, detail="Assessment not found")
    try:
        updated = await submit_assessment(db, assessment, user)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    await db.commit()
    await db.refresh(updated)
    return _to_out(updated)


@router.post("/{assessment_id}/review", response_model=ConformityAssessmentOut)
async def review(
    assessment_id: str,
    body: ConformityReviewRequest,
    user: ComplianceUser,
    db: AsyncSession = Depends(get_db),
):
    assessment = await db.get(ConformityAssessment, assessment_id)
    if not assessment or assessment.org_id != user.org_id:
        raise HTTPException(status_code=404, detail="Assessment not found")
    try:
        updated = await review_assessment(
            db, assessment, user, approved=body.approved, notes=body.notes
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    await db.commit()
    await db.refresh(updated)
    return _to_out(updated)
