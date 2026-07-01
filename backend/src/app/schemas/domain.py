"""Pydantic schemas for auth and domain persistence."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str = Field(alias="fullName")
    org_name: str = Field(alias="orgName")

    model_config = {"populate_by_name": True}


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str = Field(alias="accessToken")
    refresh_token: str = Field(alias="refreshToken")
    token_type: str = Field(default="bearer", alias="tokenType")

    model_config = {"populate_by_name": True}


class RefreshRequest(BaseModel):
    refresh_token: str = Field(alias="refreshToken")

    model_config = {"populate_by_name": True}


class UserOut(BaseModel):
    id: str
    email: str
    full_name: str = Field(alias="fullName")
    role: str
    org_id: str = Field(alias="orgId")
    is_platform_admin: bool = Field(default=False, alias="isPlatformAdmin")

    model_config = {"populate_by_name": True, "from_attributes": True}


class ProjectCreate(BaseModel):
    client_id: str | None = Field(default=None, alias="clientId")
    project_name: str = Field(alias="projectName")
    use_case: str = Field(default="", alias="useCase")
    system_description: str = Field(alias="systemDescription")
    sector: str = ""
    inputs_and_outputs: str = Field(default="", alias="inputsAndOutputs")
    has_human_oversight: bool = Field(default=True, alias="hasHumanOversight")
    decision_making_degree: str = Field(default="", alias="decisionMakingDegree")
    risk_level: str | None = Field(default=None, alias="riskLevel")
    rationale: str | None = None
    annex_iii_category: str | None = Field(default=None, alias="annexIIIcategory")
    applicable_requirements: list[str] | None = Field(default=None, alias="applicableRequirements")
    suggested_mitigations: list[str] | None = Field(default=None, alias="suggestedMitigations")
    derogations_available: list[str] | None = Field(default=None, alias="derogationsAvailable")
    risk_score: int | None = Field(default=None, alias="riskScore")
    scan_score: int | None = Field(default=None, alias="scanScore")
    scan_issues: list[dict] | None = Field(default=None, alias="scanIssues")

    model_config = {"populate_by_name": True}


class ProjectUpdate(BaseModel):
    scan_score: int | None = Field(default=None, alias="scanScore")
    scan_issues: list[dict] | None = Field(default=None, alias="scanIssues")

    model_config = {"populate_by_name": True}


class ProjectOut(BaseModel):
    id: str
    project_name: str = Field(alias="projectName")
    use_case: str = Field(alias="useCase")
    system_description: str = Field(alias="systemDescription")
    sector: str
    inputs_and_outputs: str = Field(alias="inputsAndOutputs")
    has_human_oversight: bool = Field(alias="hasHumanOversight")
    decision_making_degree: str = Field(alias="decisionMakingDegree")
    risk_level: str | None = Field(default=None, alias="riskLevel")
    rationale: str | None = None
    annex_iii_category: str | None = Field(default=None, alias="annexIIIcategory")
    applicable_requirements: list[str] | None = Field(default=None, alias="applicableRequirements")
    suggested_mitigations: list[str] | None = Field(default=None, alias="suggestedMitigations")
    derogations_available: list[str] | None = Field(default=None, alias="derogationsAvailable")
    risk_score: int | None = Field(default=None, alias="riskScore")
    scan_score: int | None = Field(default=None, alias="scanScore")
    scan_issues: list[dict] | None = Field(default=None, alias="scanIssues")
    created_at: datetime = Field(alias="createdAt")

    model_config = {"populate_by_name": True, "from_attributes": True}


class DocCreate(BaseModel):
    project_id: str | None = Field(default=None, alias="projectId")
    doc_type: str = Field(alias="docType")
    title: str
    markdown: str

    model_config = {"populate_by_name": True}


class DocOut(BaseModel):
    id: str
    project_id: str = Field(alias="projectId")
    doc_type: str = Field(alias="docType")
    title: str
    markdown: str
    created_at: datetime = Field(alias="createdAt")

    model_config = {"populate_by_name": True, "from_attributes": True}


class AuditEventOut(BaseModel):
    id: str
    action: str
    entity_type: str = Field(alias="entityType")
    entity_id: str | None = Field(default=None, alias="entityId")
    summary: str
    created_at: datetime = Field(alias="createdAt")

    model_config = {"populate_by_name": True, "from_attributes": True}


class GitHubConnectRequest(BaseModel):
    repo_full_name: str = Field(alias="repoFullName")
    access_token: str = Field(alias="accessToken")
    webhook_secret: str | None = Field(default=None, alias="webhookSecret")
    default_project_id: str | None = Field(default=None, alias="defaultProjectId")
    mock: bool = False

    model_config = {"populate_by_name": True}


class GitHubStatusOut(BaseModel):
    connected: bool
    repo_full_name: str | None = Field(default=None, alias="repoFullName")
    default_project_id: str | None = Field(default=None, alias="defaultProjectId")
    webhook_url: str = Field(alias="webhookUrl")
    auth_method: str | None = Field(default=None, alias="authMethod")
    github_login: str | None = Field(default=None, alias="githubLogin")
    oauth_configured: bool = Field(default=False, alias="oauthConfigured")

    model_config = {"populate_by_name": True}


class LocalImportRequest(BaseModel):
    projects: list[ProjectCreate] = Field(default_factory=list)
    documents: list[DocCreate] = Field(default_factory=list)


class OrgSettingsOut(BaseModel):
    zero_retention: bool = Field(alias="zeroRetention")
    active_frameworks: list[str] = Field(default_factory=list, alias="activeFrameworks")

    model_config = {"populate_by_name": True, "from_attributes": True}


class OrgSettingsUpdate(BaseModel):
    zero_retention: bool | None = Field(default=None, alias="zeroRetention")
    active_frameworks: list[str] | None = Field(default=None, alias="activeFrameworks")

    model_config = {"populate_by_name": True}


class ExportFormat(BaseModel):
    format: Literal["markdown", "pdf"] = "markdown"
