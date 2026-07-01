"""Compliance API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import OptionalAuthCtx
from app.core.config import Settings, get_settings
from app.core.ratelimit import enforce_compliance_rate_limit
from app.db.session import get_db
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
from app.services.billing import PlanLimitError, increment_api_calls, increment_scans
from app.services.compliance_engine import (
    classify_system,
    enhance_prompt,
    generate_document,
    scan_repository,
)
from app.services.gemini_client import GeminiApiError, GeminiNotConfiguredError

router = APIRouter(tags=["compliance"])


def _handle_gemini_error(exc: Exception) -> HTTPException:
    if isinstance(exc, GeminiNotConfiguredError):
        return HTTPException(status_code=401, detail=str(exc))
    if isinstance(exc, GeminiApiError):
        return HTTPException(status_code=502, detail=str(exc))
    return HTTPException(status_code=500, detail="Internal compliance engine failure")


async def _enforce_usage(
    db: AsyncSession,
    ctx: OptionalAuthCtx,
    settings: Settings,
    *,
    scan: bool = False,
) -> None:
    if settings.require_compliance_auth and not ctx:
        raise HTTPException(
            status_code=401,
            detail="Authentication required (Bearer token or X-API-Key)",
        )
    if not ctx:
        return
    if ctx.api_key:
        ctx.require_scope("compliance:write")
    try:
        if scan:
            await increment_scans(db, ctx.org_id)
        else:
            await increment_api_calls(db, ctx.org_id)
        await db.commit()
    except PlanLimitError as exc:
        raise HTTPException(status_code=402, detail=str(exc)) from exc


@router.post("/classify", response_model=ClassifyResponse)
async def classify(
    req: ClassifyRequest,
    ctx: OptionalAuthCtx,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
    _: None = Depends(enforce_compliance_rate_limit),
) -> ClassifyResponse:
    if not req.project_name or not req.system_description:
        raise HTTPException(
            status_code=400, detail="Project Name and System Description are required."
        )
    await _enforce_usage(db, ctx, settings)
    try:
        return await classify_system(get_settings(), req)
    except HTTPException:
        raise
    except Exception as exc:
        raise _handle_gemini_error(exc) from exc


@router.post("/generate-docs", response_model=GenerateDocsResponse)
async def generate_docs(
    req: GenerateDocsRequest,
    ctx: OptionalAuthCtx,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
    _: None = Depends(enforce_compliance_rate_limit),
) -> GenerateDocsResponse:
    if not req.project:
        raise HTTPException(
            status_code=400, detail="Project details are required for generating documents."
        )
    await _enforce_usage(db, ctx, settings)
    try:
        return await generate_document(get_settings(), req)
    except HTTPException:
        raise
    except Exception as exc:
        raise _handle_gemini_error(exc) from exc


@router.post("/scan-repo", response_model=ScanRepoResponse)
async def scan_repo(
    req: ScanRepoRequest,
    ctx: OptionalAuthCtx,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
    _: None = Depends(enforce_compliance_rate_limit),
) -> ScanRepoResponse:
    if not req.files:
        raise HTTPException(
            status_code=400,
            detail="Please provide files to perform a compliance scan.",
        )
    await _enforce_usage(db, ctx, settings, scan=True)
    try:
        return await scan_repository(get_settings(), req)
    except HTTPException:
        raise
    except Exception as exc:
        raise _handle_gemini_error(exc) from exc


@router.post("/enhance-prompt", response_model=EnhancePromptResponse)
async def enhance_prompt_route(
    req: EnhancePromptRequest,
    ctx: OptionalAuthCtx,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
    _: None = Depends(enforce_compliance_rate_limit),
) -> EnhancePromptResponse:
    if not req.raw_prompt:
        raise HTTPException(
            status_code=400,
            detail="Please provide a raw prompt template to enhance.",
        )
    await _enforce_usage(db, ctx, settings)
    try:
        return await enhance_prompt(get_settings(), req)
    except HTTPException:
        raise
    except Exception as exc:
        raise _handle_gemini_error(exc) from exc
