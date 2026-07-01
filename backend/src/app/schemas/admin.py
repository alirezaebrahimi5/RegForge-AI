"""Platform admin schemas."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.domain import UserOut


class AdminAccessOut(BaseModel):
    allowed: bool


class AdminStatsOut(BaseModel):
    organizations: int
    users: int
    projects: int
    subscriptions_by_plan: dict[str, int] = Field(alias="subscriptionsByPlan")
    api_calls_this_month: int = Field(alias="apiCallsThisMonth")
    scans_this_month: int = Field(alias="scansThisMonth")
    monitor_alerts: int = Field(alias="monitorAlerts")

    model_config = {"populate_by_name": True}


class AdminOrganizationOut(BaseModel):
    id: str
    name: str
    plan_id: str = Field(alias="planId")
    plan_status: str = Field(alias="planStatus")
    user_count: int = Field(alias="userCount")
    project_count: int = Field(alias="projectCount")
    created_at: datetime = Field(alias="createdAt")

    model_config = {"populate_by_name": True}


class AdminUserOut(BaseModel):
    id: str
    email: str
    full_name: str = Field(alias="fullName")
    role: str
    org_id: str = Field(alias="orgId")
    org_name: str = Field(alias="orgName")
    created_at: datetime = Field(alias="createdAt")

    model_config = {"populate_by_name": True}


class AdminUserRoleUpdate(BaseModel):
    role: str


class AdminOrgPlanUpdate(BaseModel):
    plan_id: str = Field(alias="planId")

    model_config = {"populate_by_name": True}


class AdminAuditOut(BaseModel):
    id: str
    org_id: str = Field(alias="orgId")
    org_name: str = Field(alias="orgName")
    user_id: str | None = Field(default=None, alias="userId")
    action: str
    entity_type: str = Field(alias="entityType")
    summary: str
    created_at: datetime = Field(alias="createdAt")

    model_config = {"populate_by_name": True}


class AdminImpersonateOut(BaseModel):
    access_token: str = Field(alias="accessToken")
    refresh_token: str = Field(alias="refreshToken")
    user: UserOut

    model_config = {"populate_by_name": True}
