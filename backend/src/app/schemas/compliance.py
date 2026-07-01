"""Pydantic schemas for compliance API."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class CodeFile(BaseModel):
    name: str
    content: str


class ClassifyRequest(BaseModel):
    project_name: str = Field(alias="projectName")
    use_case: str | None = Field(default=None, alias="useCase")
    system_description: str = Field(alias="systemDescription")
    sector: str | None = None
    inputs_and_outputs: str | None = Field(default=None, alias="inputsAndOutputs")
    has_human_oversight: bool | None = Field(default=None, alias="hasHumanOversight")
    decision_making_degree: str | None = Field(default=None, alias="decisionMakingDegree")
    code_files: list[CodeFile] | None = Field(default=None, alias="codeFiles")

    model_config = {"populate_by_name": True}


class ClassifyResponse(BaseModel):
    risk_level: str = Field(alias="riskLevel")
    rationale: str
    annex_iii_category: str | None = Field(default=None, alias="annexIIIcategory")
    applicable_requirements: list[str] = Field(alias="applicableRequirements")
    suggested_mitigations: list[str] = Field(alias="suggestedMitigations")
    derogations_available: list[str] = Field(alias="derogationsAvailable")
    risk_score: int = Field(alias="riskScore")

    model_config = {"populate_by_name": True}


class ProjectContext(BaseModel):
    project_name: str = Field(alias="projectName")
    sector: str | None = None
    risk_level: str | None = Field(default=None, alias="riskLevel")
    use_case: str | None = Field(default=None, alias="useCase")
    rationale: str | None = None
    annex_iii_category: str | None = Field(default=None, alias="annexIIIcategory")
    has_human_oversight: bool | None = Field(default=None, alias="hasHumanOversight")
    decision_making_degree: str | None = Field(default=None, alias="decisionMakingDegree")

    model_config = {"populate_by_name": True}


class GenerateDocsRequest(BaseModel):
    project: ProjectContext
    doc_type: str = Field(alias="docType")
    additional_instructions: str | None = Field(default=None, alias="additionalInstructions")

    model_config = {"populate_by_name": True}


class GenerateDocsResponse(BaseModel):
    title: str
    markdown: str


class ScanRepoRequest(BaseModel):
    files: list[CodeFile]


class ScanIssue(BaseModel):
    severity: Literal["critical", "warning", "info"]
    file: str
    line: int | None = None
    category: str
    message: str
    suggestion: str


class ScanRepoResponse(BaseModel):
    overall_score: int = Field(alias="overallScore")
    issues: list[ScanIssue]

    model_config = {"populate_by_name": True}


class EnhancePromptRequest(BaseModel):
    raw_prompt: str = Field(alias="rawPrompt")
    system_objective: str | None = Field(default=None, alias="systemObjective")

    model_config = {"populate_by_name": True}


class EnhancePromptResponse(BaseModel):
    enhanced_prompt: str = Field(alias="enhancedPrompt")
    explanation: str

    model_config = {"populate_by_name": True}
