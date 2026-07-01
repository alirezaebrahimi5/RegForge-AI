"""Local storage import for early adopters."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.db.session import get_db
from app.models import GeneratedDoc, Project
from app.schemas.domain import LocalImportRequest, ProjectOut
from app.services.audit import record_audit

router = APIRouter(prefix="/import", tags=["import"])


@router.post("/local", response_model=list[ProjectOut])
async def import_local_data(
    body: LocalImportRequest,
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    created: list[Project] = []
    project_id_map: dict[str, str] = {}

    for item in body.projects:
        project = Project(
            org_id=user.org_id,
            project_name=item.project_name,
            use_case=item.use_case,
            system_description=item.system_description,
            sector=item.sector,
            inputs_and_outputs=item.inputs_and_outputs,
            has_human_oversight=item.has_human_oversight,
            decision_making_degree=item.decision_making_degree,
            risk_level=item.risk_level,
            rationale=item.rationale,
            annex_iii_category=item.annex_iii_category,
            applicable_requirements=item.applicable_requirements,
            suggested_mitigations=item.suggested_mitigations,
            derogations_available=item.derogations_available,
            risk_score=item.risk_score,
            scan_score=item.scan_score,
            scan_issues=item.scan_issues,
        )
        db.add(project)
        await db.flush()
        created.append(project)
        if item.client_id:
            project_id_map[item.client_id] = project.id

    for doc in body.documents:
        project_id = doc.project_id
        if project_id and project_id in project_id_map:
            project_id = project_id_map[project_id]
        elif not project_id and created:
            project_id = created[0].id
        if project_id:
            db.add(
                GeneratedDoc(
                    project_id=project_id,
                    doc_type=doc.doc_type,
                    title=doc.title,
                    markdown=doc.markdown,
                )
            )

    await record_audit(
        db,
        org_id=user.org_id,
        user_id=user.id,
        action="import_local",
        entity_type="organization",
        entity_id=user.org_id,
        summary=f"Imported {len(created)} projects from local storage",
        payload={"projectCount": len(created), "docCount": len(body.documents)},
    )
    await db.commit()
    for project in created:
        await db.refresh(project)
    return [ProjectOut.model_validate(p) for p in created]
