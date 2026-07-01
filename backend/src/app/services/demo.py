"""Demo account seeding for full-app evaluation."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.models import Organization, Project, User
from app.services.auth import register_user
from app.services.billing import mock_upgrade

DEMO_ORG_NAME = "RegForge Demo Org"


async def seed_demo_account(db: AsyncSession, settings: Settings) -> User | None:
    if not settings.seed_demo_account:
        return None

    existing = await db.scalar(select(User).where(User.email == settings.demo_email.lower()))
    if existing:
        return existing

    user = await register_user(
        db,
        email=settings.demo_email,
        password=settings.demo_password,
        full_name="Demo Compliance Lead",
        org_name=DEMO_ORG_NAME,
    )

    org = await db.get(Organization, user.org_id)
    if org:
        org.active_frameworks = ["eu_ai_act", "iso_42001", "nist_ai_rmf"]

    await mock_upgrade(db, user.org_id, "pro")

    sample = Project(
        org_id=user.org_id,
        project_name="Demo Hiring AI",
        use_case="Automated candidate screening",
        system_description="ML system scoring job applicants against role requirements.",
        sector="Employment & HR",
        inputs_and_outputs="CV text, job description → suitability score",
        has_human_oversight=True,
        decision_making_degree="Assists human recruiters",
        risk_level="High-Risk",
        rationale="Annex III employment-related AI with significant impact on candidates.",
        annex_iii_category="Employment, workers management and access to self-employment",
        applicable_requirements=[
            "Article 9 — Risk management system",
            "Article 10 — Data governance",
            "Article 14 — Human oversight",
        ],
        suggested_mitigations=[
            "Document bias testing on protected attributes",
            "Enable human review before adverse decisions",
        ],
        risk_score=72,
        scan_score=68,
    )
    db.add(sample)
    await db.commit()
    await db.refresh(user)
    return user


async def get_demo_user(db: AsyncSession, settings: Settings) -> User | None:
    if not settings.seed_demo_account:
        return None
    return await db.scalar(select(User).where(User.email == settings.demo_email.lower()))
