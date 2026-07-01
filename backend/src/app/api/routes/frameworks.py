"""Multi-framework pack routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.db.session import get_db
from app.schemas.m4 import FrameworkPackOut
from app.services.billing import get_plan_for_org
from app.services.framework_packs import FRAMEWORK_PACKS, list_framework_packs

router = APIRouter(prefix="/frameworks", tags=["frameworks"])


@router.get("", response_model=list[FrameworkPackOut])
async def get_frameworks(user: CurrentUser, db: AsyncSession = Depends(get_db)):
    plan = await get_plan_for_org(db, user.org_id)
    allowed = set(plan["frameworks"])
    packs = []
    for pack in list_framework_packs():
        pack["available"] = pack["id"] in allowed
        packs.append(
            FrameworkPackOut(
                id=pack["id"],
                name=pack["name"],
                description=pack["description"],
                item_count=pack["itemCount"],
            )
        )
    return packs


@router.get("/catalog")
async def framework_catalog():
    return {
        "packs": list_framework_packs(),
        "details": {
            pid: {"name": p["name"], "description": p["description"]}
            for pid, p in FRAMEWORK_PACKS.items()
        },
    }
