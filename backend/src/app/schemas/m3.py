"""M3 schemas: monitoring, conformity, GitHub OAuth."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field


class MonitorConfigUpdate(BaseModel):
    enabled: bool = True
    interval_hours: int = Field(default=24, alias="intervalHours", ge=1, le=168)
    reset_baseline: bool = Field(default=False, alias="resetBaseline")

    model_config = {"populate_by_name": True}


class MonitorConfigOut(BaseModel):
    id: str
    project_id: str = Field(alias="projectId")
    enabled: bool
    interval_hours: int = Field(alias="intervalHours")
    baseline_risk_score: int | None = Field(default=None, alias="baselineRiskScore")
    baseline_scan_score: int | None = Field(default=None, alias="baselineScanScore")
    last_run_at: datetime | None = Field(default=None, alias="lastRunAt")
    next_run_at: datetime | None = Field(default=None, alias="nextRunAt")

    model_config = {"populate_by_name": True, "from_attributes": True}


class MonitorAlertOut(BaseModel):
    id: str
    project_id: str = Field(alias="projectId")
    severity: str
    alert_type: str = Field(alias="alertType")
    message: str
    metrics: dict | None = None
    acknowledged: bool
    created_at: datetime = Field(alias="createdAt")

    model_config = {"populate_by_name": True, "from_attributes": True}


class ChecklistStepOut(BaseModel):
    id: str
    article: str
    title: str
    framework: str | None = None
    completed: bool
    notes: str = ""
    completed_at: str | None = Field(default=None, alias="completedAt")

    model_config = {"populate_by_name": True}


class ConformityAssessmentOut(BaseModel):
    id: str
    project_id: str = Field(alias="projectId")
    status: str
    checklist: list[ChecklistStepOut]
    reviewer_notes: str | None = Field(default=None, alias="reviewerNotes")
    submitted_at: datetime | None = Field(default=None, alias="submittedAt")
    reviewed_at: datetime | None = Field(default=None, alias="reviewedAt")
    created_at: datetime = Field(alias="createdAt")

    model_config = {"populate_by_name": True}


class ChecklistStepUpdate(BaseModel):
    completed: bool
    notes: str | None = None


class ConformityReviewRequest(BaseModel):
    approved: bool
    notes: str | None = None


class GitHubOAuthStartOut(BaseModel):
    authorize_url: str | None = Field(default=None, alias="authorizeUrl")
    oauth_configured: bool = Field(alias="oauthConfigured")
    mock_available: bool = Field(alias="mockAvailable")

    model_config = {"populate_by_name": True}
