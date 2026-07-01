"""Project and document persistence routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.db.session import get_db
from app.models import GeneratedDoc, Project, ScanRun
from app.schemas.domain import DocCreate, DocOut, ProjectCreate, ProjectOut, ProjectUpdate
from app.services.audit import record_audit
from app.services.billing import PlanLimitError, check_project_limit

router = APIRouter(tags=["projects"])


def _project_to_out(project: Project) -> ProjectOut:
    return ProjectOut.model_validate(project)


@router.get("/projects", response_model=list[ProjectOut])
async def list_projects(user: CurrentUser, db: AsyncSession = Depends(get_db)):
    result = await db.scalars(
        select(Project)
        .where(Project.org_id == user.org_id)
        .order_by(Project.created_at.desc())
    )
    return [_project_to_out(p) for p in result.all()]


@router.post("/projects", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
async def create_project(
    body: ProjectCreate,
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    try:
        await check_project_limit(db, user.org_id)
    except PlanLimitError as exc:
        raise HTTPException(status_code=402, detail=str(exc)) from exc

    project = Project(
        org_id=user.org_id,
        project_name=body.project_name,
        use_case=body.use_case,
        system_description=body.system_description,
        sector=body.sector,
        inputs_and_outputs=body.inputs_and_outputs,
        has_human_oversight=body.has_human_oversight,
        decision_making_degree=body.decision_making_degree,
        risk_level=body.risk_level,
        rationale=body.rationale,
        annex_iii_category=body.annex_iii_category,
        applicable_requirements=body.applicable_requirements,
        suggested_mitigations=body.suggested_mitigations,
        derogations_available=body.derogations_available,
        risk_score=body.risk_score,
        scan_score=body.scan_score,
        scan_issues=body.scan_issues,
    )
    db.add(project)
    await record_audit(
        db,
        org_id=user.org_id,
        user_id=user.id,
        action="classify",
        entity_type="project",
        entity_id=project.id,
        summary=f"Classified project {project.project_name} as {project.risk_level or 'unknown'}",
        payload={"riskScore": project.risk_score},
    )
    await db.commit()
    await db.refresh(project)
    return _project_to_out(project)


@router.get("/projects/{project_id}", response_model=ProjectOut)
async def get_project(project_id: str, user: CurrentUser, db: AsyncSession = Depends(get_db)):
    project = await _get_org_project(db, user.org_id, project_id)
    return _project_to_out(project)


@router.patch("/projects/{project_id}", response_model=ProjectOut)
async def update_project(
    project_id: str,
    body: ProjectUpdate,
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    project = await _get_org_project(db, user.org_id, project_id)
    if body.scan_score is not None:
        project.scan_score = body.scan_score
    if body.scan_issues is not None:
        project.scan_issues = body.scan_issues
        db.add(
            ScanRun(
                project_id=project.id,
                overall_score=body.scan_score or 0,
                issues=body.scan_issues,
                source="manual",
            )
        )
        await record_audit(
            db,
            org_id=user.org_id,
            user_id=user.id,
            action="scan",
            entity_type="project",
            entity_id=project.id,
            summary=f"Compliance scan completed for {project.project_name}",
            payload={"overallScore": body.scan_score},
        )
    await db.commit()
    await db.refresh(project)
    return _project_to_out(project)


@router.delete("/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(project_id: str, user: CurrentUser, db: AsyncSession = Depends(get_db)):
    project = await _get_org_project(db, user.org_id, project_id)
    await db.delete(project)
    await record_audit(
        db,
        org_id=user.org_id,
        user_id=user.id,
        action="delete",
        entity_type="project",
        entity_id=project_id,
        summary=f"Deleted project {project.project_name}",
    )
    await db.commit()


@router.get("/projects/{project_id}/docs", response_model=list[DocOut])
async def list_docs(project_id: str, user: CurrentUser, db: AsyncSession = Depends(get_db)):
    await _get_org_project(db, user.org_id, project_id)
    result = await db.scalars(
        select(GeneratedDoc)
        .where(GeneratedDoc.project_id == project_id)
        .order_by(GeneratedDoc.created_at.desc())
    )
    return [DocOut.model_validate(doc) for doc in result.all()]


@router.post(
    "/projects/{project_id}/docs",
    response_model=DocOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_doc(
    project_id: str,
    body: DocCreate,
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    project = await _get_org_project(db, user.org_id, project_id)
    doc = GeneratedDoc(
        project_id=project.id,
        doc_type=body.doc_type,
        title=body.title,
        markdown=body.markdown,
    )
    db.add(doc)
    await record_audit(
        db,
        org_id=user.org_id,
        user_id=user.id,
        action="generate_doc",
        entity_type="document",
        entity_id=doc.id,
        summary=f"Generated {body.doc_type} for {project.project_name}",
    )
    await db.commit()
    await db.refresh(doc)
    return DocOut.model_validate(doc)


async def _get_org_project(db: AsyncSession, org_id: str, project_id: str) -> Project:
    project = await db.get(Project, project_id)
    if not project or project.org_id != org_id:
        raise HTTPException(status_code=404, detail="Project not found")
    return project
