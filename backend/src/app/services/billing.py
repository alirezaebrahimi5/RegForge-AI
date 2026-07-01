"""Subscription plans, usage tracking, and Stripe integration."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime

import httpx
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.models import OrgUsage, Project, Subscription

PLANS: dict[str, dict] = {
    "free": {
        "name": "Free",
        "price_monthly": 0,
        "max_projects": 3,
        "max_api_calls_monthly": 20,
        "max_scans_monthly": 5,
        "frameworks": ["eu_ai_act"],
        "stripe_price_id": None,
        "features": {
            "monitoring": False,
            "conformity": True,
            "multi_framework": False,
            "audit_export_pdf": False,
            "unlimited_api_keys": False,
        },
    },
    "pro": {
        "name": "Pro",
        "price_monthly": 99,
        "max_projects": 25,
        "max_api_calls_monthly": 500,
        "max_scans_monthly": 100,
        "frameworks": ["eu_ai_act", "iso_42001", "nist_ai_rmf"],
        "stripe_price_id": "price_pro_monthly",
        "features": {
            "monitoring": True,
            "conformity": True,
            "multi_framework": True,
            "audit_export_pdf": True,
            "unlimited_api_keys": True,
        },
    },
    "enterprise": {
        "name": "Enterprise",
        "price_monthly": 499,
        "max_projects": 9999,
        "max_api_calls_monthly": 99999,
        "max_scans_monthly": 99999,
        "frameworks": ["eu_ai_act", "iso_42001", "nist_ai_rmf"],
        "stripe_price_id": "price_enterprise_monthly",
        "features": {
            "monitoring": True,
            "conformity": True,
            "multi_framework": True,
            "audit_export_pdf": True,
            "unlimited_api_keys": True,
        },
    },
}

PREMIUM_FEATURES: dict[str, dict] = {
    "monitoring": {"minPlan": "pro", "label": "Continuous Drift Monitor"},
    "multi_framework": {"minPlan": "pro", "label": "ISO 42001 & NIST AI RMF packs"},
    "audit_export_pdf": {"minPlan": "pro", "label": "Audit vault PDF export"},
    "unlimited_api_keys": {"minPlan": "pro", "label": "Multiple CI/CD API keys"},
}

PLAN_RANK = {"free": 0, "pro": 1, "enterprise": 2}


class PlanLimitError(Exception):
    def __init__(self, message: str, limit: str):
        super().__init__(message)
        self.limit = limit


def current_month_key() -> str:
    return datetime.now(UTC).strftime("%Y-%m")


async def get_or_create_subscription(db: AsyncSession, org_id: str) -> Subscription:
    sub = await db.scalar(select(Subscription).where(Subscription.org_id == org_id))
    if sub:
        return sub
    sub = Subscription(org_id=org_id, plan_id="free", status="active")
    db.add(sub)
    await db.flush()
    return sub


async def get_usage(db: AsyncSession, org_id: str) -> OrgUsage:
    month = current_month_key()
    usage = await db.scalar(
        select(OrgUsage).where(OrgUsage.org_id == org_id, OrgUsage.month_key == month)
    )
    if usage:
        return usage
    usage = OrgUsage(org_id=org_id, month_key=month)
    db.add(usage)
    await db.flush()
    return usage


async def count_projects(db: AsyncSession, org_id: str) -> int:
    return await db.scalar(
        select(func.count()).select_from(Project).where(Project.org_id == org_id)
    ) or 0


async def get_plan_for_org(db: AsyncSession, org_id: str) -> dict:
    sub = await get_or_create_subscription(db, org_id)
    return PLANS.get(sub.plan_id, PLANS["free"])


async def org_has_feature(db: AsyncSession, org_id: str, feature: str) -> bool:
    plan = await get_plan_for_org(db, org_id)
    return bool(plan.get("features", {}).get(feature, False))


async def require_org_feature(db: AsyncSession, org_id: str, feature: str) -> None:
    if not await org_has_feature(db, org_id, feature):
        meta = PREMIUM_FEATURES.get(feature, {})
        label = meta.get("label", feature)
        min_plan = meta.get("minPlan", "pro")
        raise PlanLimitError(
            f"{label} requires the {min_plan.title()} plan or higher",
            feature,
        )


async def check_project_limit(db: AsyncSession, org_id: str) -> None:
    plan = await get_plan_for_org(db, org_id)
    count = await count_projects(db, org_id)
    if count >= plan["max_projects"]:
        raise PlanLimitError(
            f"Project limit reached ({plan['max_projects']} on {plan['name']} plan)",
            "projects",
        )


async def increment_api_calls(db: AsyncSession, org_id: str, amount: int = 1) -> None:
    plan = await get_plan_for_org(db, org_id)
    usage = await get_usage(db, org_id)
    if usage.api_calls + amount > plan["max_api_calls_monthly"]:
        raise PlanLimitError(
            f"Monthly API call limit reached ({plan['max_api_calls_monthly']})",
            "api_calls",
        )
    usage.api_calls += amount


async def increment_scans(db: AsyncSession, org_id: str, amount: int = 1) -> None:
    plan = await get_plan_for_org(db, org_id)
    usage = await get_usage(db, org_id)
    if usage.scans + amount > plan["max_scans_monthly"]:
        raise PlanLimitError(
            f"Monthly scan limit reached ({plan['max_scans_monthly']})",
            "scans",
        )
    usage.scans += amount


async def mock_upgrade(db: AsyncSession, org_id: str, plan_id: str) -> Subscription:
    if plan_id not in PLANS or plan_id == "free":
        raise ValueError("Invalid plan")
    sub = await get_or_create_subscription(db, org_id)
    sub.plan_id = plan_id
    sub.status = "active"
    sub.stripe_subscription_id = f"mock_sub_{org_id[:8]}"
    await db.flush()
    return sub


@dataclass
class CheckoutResult:
    checkout_url: str | None
    mock_upgraded: bool
    plan_id: str


async def create_checkout(
    db: AsyncSession,
    settings: Settings,
    *,
    org_id: str,
    plan_id: str,
    customer_email: str,
) -> CheckoutResult:
    if plan_id not in ("pro", "enterprise"):
        raise ValueError("Only pro or enterprise plans require checkout")

    if not settings.stripe_configured:
        await mock_upgrade(db, org_id, plan_id)
        return CheckoutResult(
            checkout_url=f"{settings.frontend_base_url}/billing?upgraded={plan_id}",
            mock_upgraded=True,
            plan_id=plan_id,
        )

    plan = PLANS[plan_id]
    sub = await get_or_create_subscription(db, org_id)

    async with httpx.AsyncClient(timeout=30) as client:
        data = {
            "mode": "subscription",
            "success_url": f"{settings.frontend_base_url}/billing?success=1",
            "cancel_url": f"{settings.frontend_base_url}/billing?cancelled=1",
            "client_reference_id": org_id,
            "customer_email": customer_email,
            "line_items[0][price]": plan["stripe_price_id"],
            "line_items[0][quantity]": "1",
            "metadata[org_id]": org_id,
            "metadata[plan_id]": plan_id,
        }
        if sub.stripe_customer_id:
            data["customer"] = sub.stripe_customer_id
            data.pop("customer_email", None)

        res = await client.post(
            "https://api.stripe.com/v1/checkout/sessions",
            data=data,
            auth=(settings.stripe_secret_key or "", ""),
        )
        if res.status_code >= 400:
            raise RuntimeError(res.text[:300])
        session = res.json()
        return CheckoutResult(
            checkout_url=session.get("url"),
            mock_upgraded=False,
            plan_id=plan_id,
        )


async def handle_stripe_webhook(db: AsyncSession, payload: dict) -> None:
    event_type = payload.get("type", "")
    data = payload.get("data", {}).get("object", {})

    if event_type == "checkout.session.completed":
        org_id = data.get("metadata", {}).get("org_id") or data.get("client_reference_id")
        plan_id = data.get("metadata", {}).get("plan_id", "pro")
        if org_id:
            sub = await get_or_create_subscription(db, org_id)
            sub.plan_id = plan_id
            sub.status = "active"
            sub.stripe_customer_id = data.get("customer")
            sub.stripe_subscription_id = data.get("subscription")
    elif event_type in {"customer.subscription.deleted", "customer.subscription.updated"}:
        stripe_sub_id = data.get("id")
        sub = await db.scalar(
            select(Subscription).where(Subscription.stripe_subscription_id == stripe_sub_id)
        )
        if sub:
            status = data.get("status", "active")
            if status in {"canceled", "unpaid", "past_due"}:
                sub.plan_id = "free"
                sub.status = status
            else:
                sub.status = "active"
