"""Public API key management."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import AdminUser
from app.db.session import get_db
from app.schemas.m4 import ApiKeyCreate, ApiKeyCreatedOut, ApiKeyOut
from app.services.api_keys import create_api_key, list_api_keys, revoke_api_key
from app.services.audit import record_audit
from app.services.billing import get_plan_for_org

router = APIRouter(prefix="/api-keys", tags=["api-keys"])


@router.get("", response_model=list[ApiKeyOut])
async def get_api_keys(user: AdminUser, db: AsyncSession = Depends(get_db)):
    keys = await list_api_keys(db, user.org_id)
    return [ApiKeyOut.model_validate(k) for k in keys]


@router.post("", response_model=ApiKeyCreatedOut, status_code=status.HTTP_201_CREATED)
async def create_key(
    body: ApiKeyCreate,
    user: AdminUser,
    db: AsyncSession = Depends(get_db),
):
    plan = await get_plan_for_org(db, user.org_id)
    if user.org_id and plan["name"] == "Free":
        existing = await list_api_keys(db, user.org_id)
        if len(existing) >= 1:
            raise HTTPException(
                status_code=402,
                detail="Free plan allows 1 API key. Upgrade to Pro for more.",
            )

    created = await create_api_key(
        db, org_id=user.org_id, name=body.name, scopes=body.scopes
    )
    await record_audit(
        db,
        org_id=user.org_id,
        user_id=user.id,
        action="api_key_create",
        entity_type="api_key",
        entity_id=created.record.id,
        summary=f"Created API key {body.name}",
    )
    await db.commit()
    await db.refresh(created.record)
    out = ApiKeyOut.model_validate(created.record)
    return ApiKeyCreatedOut(
        id=out.id,
        name=out.name,
        key_prefix=out.key_prefix,
        scopes=out.scopes,
        last_used_at=out.last_used_at,
        created_at=out.created_at,
        secret=created.secret,
    )


@router.delete("/{key_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_key(key_id: str, user: AdminUser, db: AsyncSession = Depends(get_db)):
    ok = await revoke_api_key(db, user.org_id, key_id)
    if not ok:
        raise HTTPException(status_code=404, detail="API key not found")
    await record_audit(
        db,
        org_id=user.org_id,
        user_id=user.id,
        action="api_key_revoke",
        entity_type="api_key",
        entity_id=key_id,
        summary="Revoked API key",
    )
    await db.commit()
