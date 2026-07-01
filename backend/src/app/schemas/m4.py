"""M4 schemas: billing, API keys, frameworks."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field


class PlanOut(BaseModel):
    id: str
    name: str
    price_monthly: int = Field(alias="priceMonthly")
    max_projects: int = Field(alias="maxProjects")
    max_api_calls_monthly: int = Field(alias="maxApiCallsMonthly")
    max_scans_monthly: int = Field(alias="maxScansMonthly")
    frameworks: list[str]

    model_config = {"populate_by_name": True}


class SubscriptionOut(BaseModel):
    plan_id: str = Field(alias="planId")
    status: str
    current_period_end: datetime | None = Field(default=None, alias="currentPeriodEnd")

    model_config = {"populate_by_name": True, "from_attributes": True}


class UsageOut(BaseModel):
    month_key: str = Field(alias="monthKey")
    api_calls: int = Field(alias="apiCalls")
    scans: int
    projects: int
    limits: PlanOut

    model_config = {"populate_by_name": True}


class CheckoutRequest(BaseModel):
    plan_id: str = Field(alias="planId")

    model_config = {"populate_by_name": True}


class CheckoutOut(BaseModel):
    checkout_url: str | None = Field(default=None, alias="checkoutUrl")
    mock_upgraded: bool = Field(alias="mockUpgraded")
    plan_id: str = Field(alias="planId")

    model_config = {"populate_by_name": True}


class ApiKeyCreate(BaseModel):
    name: str = Field(min_length=1, max_length=128)
    scopes: list[str] | None = None


class ApiKeyOut(BaseModel):
    id: str
    name: str
    key_prefix: str = Field(alias="keyPrefix")
    scopes: list[str]
    last_used_at: datetime | None = Field(default=None, alias="lastUsedAt")
    created_at: datetime = Field(alias="createdAt")

    model_config = {"populate_by_name": True, "from_attributes": True}


class ApiKeyCreatedOut(ApiKeyOut):
    secret: str


class FrameworkPackOut(BaseModel):
    id: str
    name: str
    description: str
    item_count: int = Field(alias="itemCount")

    model_config = {"populate_by_name": True}
