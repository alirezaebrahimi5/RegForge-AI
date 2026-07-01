"""Public runtime configuration for the frontend."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import OptionalAuthCtx
from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.services.billing import (
    PLANS,
    PREMIUM_FEATURES,
    get_or_create_subscription,
    get_plan_for_org,
)

router = APIRouter(prefix="/config", tags=["config"])


@router.get("/public")
async def public_config(settings: Settings = Depends(get_settings)) -> dict:
    return {
        "demoAvailable": settings.demo_enabled,
        "demoEmail": settings.demo_email if settings.demo_enabled else None,
        "demoPassword": settings.demo_password if settings.demo_enabled else None,
        "stripeConfigured": settings.stripe_configured,
        "mockBillingAvailable": settings.mock_billing_available,
        "mockIntegrationsAvailable": settings.mock_integrations_enabled,
        "requireComplianceAuth": settings.require_compliance_auth,
        "premiumFeatures": PREMIUM_FEATURES,
        "plans": [
            {
                "id": plan_id,
                "name": plan["name"],
                "features": plan.get("features", {}),
            }
            for plan_id, plan in PLANS.items()
        ],
    }


@router.get("/features")
async def user_features(
    ctx: OptionalAuthCtx,
    db: AsyncSession = Depends(get_db),
) -> dict:
    if not ctx:
        return {
            "planId": "free",
            "planName": "Free",
            "features": PLANS["free"].get("features", {}),
            "authenticated": False,
        }

    sub = await get_or_create_subscription(db, ctx.org_id)
    plan = await get_plan_for_org(db, ctx.org_id)
    await db.commit()
    return {
        "planId": sub.plan_id,
        "planName": plan["name"],
        "features": plan.get("features", {}),
        "authenticated": True,
    }
