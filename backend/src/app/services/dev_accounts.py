"""Development-only seeded accounts (admin + mock user)."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.models import User, UserRole
from app.services.auth import register_user


async def _get_user_by_email(db: AsyncSession, email: str) -> User | None:
    return await db.scalar(select(User).where(User.email == email.lower()))


async def seed_dev_admin_account(db: AsyncSession, settings: Settings) -> User | None:
    if not settings.dev_accounts_enabled:
        return None

    existing = await _get_user_by_email(db, settings.dev_admin_email)
    if existing:
        return existing

    user = await register_user(
        db,
        email=settings.dev_admin_email,
        password=settings.dev_admin_password,
        full_name="Platform Admin",
        org_name="RegForge Platform Admin",
    )
    user.role = UserRole.ADMIN.value
    await db.commit()
    await db.refresh(user)
    return user


async def seed_dev_mock_user_account(db: AsyncSession, settings: Settings) -> User | None:
    if not settings.dev_accounts_enabled:
        return None

    existing = await _get_user_by_email(db, settings.dev_mock_user_email)
    if existing:
        return existing

    user = await register_user(
        db,
        email=settings.dev_mock_user_email,
        password=settings.dev_mock_user_password,
        full_name="Mock Engineer",
        org_name="Acme Mock Org",
    )
    user.role = UserRole.ENGINEER.value
    await db.commit()
    await db.refresh(user)
    return user


async def seed_dev_accounts(db: AsyncSession, settings: Settings) -> None:
    await seed_dev_admin_account(db, settings)
    await seed_dev_mock_user_account(db, settings)
