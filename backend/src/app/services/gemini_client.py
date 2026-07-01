"""Gemini REST client via httpx."""

from __future__ import annotations

import json
import logging
from typing import Any

import httpx

from app.core.config import Settings

logger = logging.getLogger(__name__)

GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta"


class GeminiApiError(Exception):
    """Gemini API request failed."""


class GeminiNotConfiguredError(GeminiApiError):
    """Gemini API key is missing."""


def _require_key(settings: Settings) -> str:
    if not settings.gemini_api_key:
        raise GeminiNotConfiguredError(
            "REGFORGE_GEMINI_API_KEY is not configured. Add it to your environment."
        )
    return settings.gemini_api_key


def extract_text(response: dict[str, Any]) -> str:
    candidates = response.get("candidates") or []
    if not candidates:
        return ""
    parts = candidates[0].get("content", {}).get("parts") or []
    for part in parts:
        if "text" in part:
            return str(part["text"])
    return ""


async def generate_json(
    settings: Settings,
    *,
    prompt: str,
    temperature: float = 0.2,
) -> dict[str, Any]:
    """Call Gemini with JSON response mode, trying fallback models on overload."""
    key = _require_key(settings)
    last_error: Exception | None = None

    for model in settings.gemini_model_list:
        try:
            logger.info("Gemini request with model=%s", model)
            url = f"{GEMINI_API_BASE}/models/{model}:generateContent"
            headers = {"x-goog-api-key": key}
            body = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {
                    "responseMimeType": "application/json",
                    "temperature": temperature,
                },
            }
            async with httpx.AsyncClient(timeout=settings.ai_timeout_seconds) as client:
                res = await client.post(url, json=body, headers=headers)
                if res.status_code >= 400:
                    msg = res.text[:500].lower()
                    if any(
                        token in msg
                        for token in ("503", "unavailable", "429", "overloaded", "quota", "busy")
                    ):
                        logger.warning("Gemini model %s overloaded: %s", model, res.status_code)
                        last_error = GeminiApiError(res.text[:300])
                        continue
                    raise GeminiApiError(res.text[:300])
                text = extract_text(res.json()).strip()
                return json.loads(text or "{}")
        except json.JSONDecodeError as exc:
            raise GeminiApiError("Gemini returned invalid JSON") from exc
        except GeminiNotConfiguredError:
            raise
        except GeminiApiError as exc:
            last_error = exc
            continue
        except Exception as exc:
            last_error = exc
            continue

    if last_error:
        raise last_error
    raise GeminiApiError("All Gemini models failed")
