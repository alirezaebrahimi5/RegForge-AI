"""EU AI Act compliance prompts and Gemini orchestration."""

from __future__ import annotations

from app.core.config import Settings
from app.schemas.compliance import (
    ClassifyRequest,
    ClassifyResponse,
    EnhancePromptRequest,
    EnhancePromptResponse,
    GenerateDocsRequest,
    GenerateDocsResponse,
    ScanRepoRequest,
    ScanRepoResponse,
)
from app.services.gemini_client import generate_json


def _files_context(files: list | None, limit: int = 3000) -> str:
    if not files:
        return "No additional code files uploaded."
    chunks = []
    for item in files:
        name = item.name if hasattr(item, "name") else item.get("name", "unknown")
        content = item.content if hasattr(item, "content") else item.get("content", "")
        chunks.append(f"File: {name}\n---\n{content[:limit]}\n---")
    return "\n\n".join(chunks)


async def classify_system(settings: Settings, req: ClassifyRequest) -> ClassifyResponse:
    prompt = f"""You are a compliance officer and legal specialist on the EU AI Act (enacted August 2026).
Your task is to classify an AI system and evaluate its risks under Article 5 (Prohibited practices), Annex III (High-risk systems), and Transparency requirements (Article 52).

Project Details:
- Name: {req.project_name}
- Intended Use Case: {req.use_case or "N/A"}
- Detailed System Description: {req.system_description}
- Industry Sector: {req.sector or "N/A"}
- Data Inputs/Outputs: {req.inputs_and_outputs or "N/A"}
- Has Human Oversight mechanisms? {"Yes" if req.has_human_oversight else "No"}
- Autonomy Level: {req.decision_making_degree or "N/A"}

Analyzing Code context/prompts provided:
{_files_context(req.code_files)}

Analyze step-by-step:
1. Determine if the system is explicitly PROHIBITED under Article 5.
2. Determine if it qualifies as HIGH-RISK under Annex III.
3. If not prohibited or high-risk, determine LIMITED RISK or MINIMAL RISK.
4. Calculate a weighted riskScore from 0 to 100.
5. Compile list of applicable statutory Articles/Requirements.
6. Provide clear mitigations & derogations suggestions.

Return your response in strict JSON matching this schema:
{{
  "riskLevel": "Unacceptable" | "High-Risk" | "Limited Risk" | "Minimal Risk",
  "rationale": "Detailed explanation citing specific articles and sections of the EU AI Act.",
  "annexIIIcategory": "Specific Annex III category name or null",
  "applicableRequirements": ["Requirement title with brief scope"],
  "suggestedMitigations": ["Specific action items for engineers and compliance leads"],
  "derogationsAvailable": ["Any exceptions or justifications"],
  "riskScore": 75
}}"""
    data = await generate_json(settings, prompt=prompt, temperature=0.2)
    return ClassifyResponse.model_validate(data)


async def generate_document(settings: Settings, req: GenerateDocsRequest) -> GenerateDocsResponse:
    document_types = {
        "annex-iv": "Annex IV Technical Documentation",
        "model-card": "Standardized Model Card for EU Database registration",
        "risk-assessment": "Systemic Risk Assessment Protocol (Article 9 compliant)",
        "human-oversight": "Human Oversight Framework (Article 14 compliant)",
    }
    selected_doc = document_types.get(req.doc_type, "Annex IV Technical Documentation")
    project = req.project

    prompt = f"""You are an expert regulatory drafter for EU AI Act compliance.
Generate a comprehensive, professional, and auditor-ready compliance document.

Document to generate: {selected_doc}

Assessment Context:
- Project: {project.project_name}
- Sector: {project.sector or "N/A"}
- Assigned Risk Level: {project.risk_level or "N/A"}
- Use Case: {project.use_case or "N/A"}
- Rationale: {project.rationale or "N/A"}
- Annex III Category: {project.annex_iii_category or "N/A"}
- Human Oversight: {"Yes" if project.has_human_oversight else "No"}
- Autonomy Level: {project.decision_making_degree or "N/A"}

Additional Formatting / Context requests:
{req.additional_instructions or "Generate the most robust, structured, and complete templates with placeholder details where necessary."}

Return a JSON object:
{{
  "title": "Professional title for this document",
  "markdown": "Full content in Markdown format..."
}}"""
    data = await generate_json(settings, prompt=prompt, temperature=0.3)
    return GenerateDocsResponse.model_validate(data)


async def scan_repository(settings: Settings, req: ScanRepoRequest) -> ScanRepoResponse:
    prompt = f"""You are a compliance scanner static analyzer tailored for the EU AI Act (Annex III / IV specifications).
Analyze the following source code, prompt templates, system instructions, or configuration details.

Analyze these files:
{_files_context(req.files, limit=4000)}

Return your response in strict JSON matching this schema:
{{
  "overallScore": 85,
  "issues": [
    {{
      "severity": "critical" | "warning" | "info",
      "file": "filename.ext",
      "line": 12,
      "category": "Transparency" | "Data Governance" | "Human Oversight" | "Record-keeping" | "Security" | "Accuracy & Robustness",
      "message": "Clear explanation of the compliance gap",
      "suggestion": "Detailed code or design change to resolve the issue."
    }}
  ]
}}"""
    data = await generate_json(settings, prompt=prompt, temperature=0.2)
    return ScanRepoResponse.model_validate(data)


async def enhance_prompt(settings: Settings, req: EnhancePromptRequest) -> EnhancePromptResponse:
    prompt = f"""You are a prompt engineer and compliance expert.
Rewrite the user's prompt template so that it is robust, safe, reduces hallucinations, resists adversarial prompt injection, prevents bias, and strictly adheres to EU AI Act transparency and reliability constraints.

System Objective: {req.system_objective or "General Purpose Assistant"}
Raw Prompt to Enhance:
---
{req.raw_prompt}
---

Return a JSON object:
{{
  "enhancedPrompt": "The full enhanced prompt with robust instruction sets...",
  "explanation": "Markdown description of the compliance and alignment guardrails added."
}}"""
    data = await generate_json(settings, prompt=prompt, temperature=0.3)
    return EnhancePromptResponse.model_validate(data)
