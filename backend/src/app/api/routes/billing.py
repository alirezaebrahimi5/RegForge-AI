"""Billing and Stripe routes."""

from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import AdminUser, CurrentUser
from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.schemas.m4 import CheckoutOut, CheckoutRequest, PlanOut, SubscriptionOut, UsageOut
from app.services.audit import record_audit
from app.services.billing import (
    PLANS,
    count_projects,
    create_checkout,
    get_or_create_subscription,
    get_plan_for_org,
    get_usage,
    handle_stripe_webhook,
    mock_upgrade,
)

router = APIRouter(prefix="/billing", tags=["billing"])


@router.get("/config")
async def billing_config(settings: Settings = Depends(get_settings)) -> dict:
    return {
        "stripeConfigured": settings.stripe_configured,
        "mockBillingAvailable": settings.mock_billing_available,
    }


@router.get("/plans", response_model=list[PlanOut])
async def list_plans():
    return [
        PlanOut(
            id=plan_id,
            name=plan["name"],
            price_monthly=plan["price_monthly"],
            max_projects=plan["max_projects"],
            max_api_calls_monthly=plan["max_api_calls_monthly"],
            max_scans_monthly=plan["max_scans_monthly"],
            frameworks=plan["frameworks"],
        )
        for plan_id, plan in PLANS.items()
    ]


@router.get("/subscription", response_model=SubscriptionOut)
async def get_subscription(user: CurrentUser, db: AsyncSession = Depends(get_db)):
    sub = await get_or_create_subscription(db, user.org_id)
    await db.commit()
    return SubscriptionOut.model_validate(sub)


@router.get("/usage", response_model=UsageOut)
async def get_usage_stats(user: CurrentUser, db: AsyncSession = Depends(get_db)):
    sub = await get_or_create_subscription(db, user.org_id)
    usage = await get_usage(db, user.org_id)
    plan = await get_plan_for_org(db, user.org_id)
    projects = await count_projects(db, user.org_id)
    await db.commit()
    return UsageOut(
        month_key=usage.month_key,
        api_calls=usage.api_calls,
        scans=usage.scans,
        projects=projects,
        limits=PlanOut(
            id=sub.plan_id,
            name=plan["name"],
            price_monthly=plan["price_monthly"],
            max_projects=plan["max_projects"],
            max_api_calls_monthly=plan["max_api_calls_monthly"],
            max_scans_monthly=plan["max_scans_monthly"],
            frameworks=plan["frameworks"],
        ),
    )


@router.post("/checkout", response_model=CheckoutOut)
async def checkout(
    body: CheckoutRequest,
    user: AdminUser,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    try:
        result = await create_checkout(
            db,
            settings,
            org_id=user.org_id,
            plan_id=body.plan_id,
            customer_email=user.email,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    await record_audit(
        db,
        org_id=user.org_id,
        user_id=user.id,
        action="billing_checkout",
        entity_type="subscription",
        entity_id=user.org_id,
        summary=f"Checkout initiated for plan {body.plan_id}",
        payload={"mock": result.mock_upgraded},
    )
    await db.commit()
    return CheckoutOut(
        checkout_url=result.checkout_url,
        mock_upgraded=result.mock_upgraded,
        plan_id=result.plan_id,
    )


@router.post("/mock-upgrade", response_model=SubscriptionOut)
async def mock_upgrade_route(
    body: CheckoutRequest,
    user: AdminUser,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    if settings.is_production:
        raise HTTPException(
            status_code=400,
            detail="Mock upgrades are disabled in production",
        )
    try:
        sub = await mock_upgrade(db, user.org_id, body.plan_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    await db.commit()
    return SubscriptionOut.model_validate(sub)


@router.post("/webhook")
async def stripe_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    body = await request.body()
    payload = json.loads(body.decode() or "{}")
    await handle_stripe_webhook(db, payload)
    await db.commit()
    return {"received": True}
