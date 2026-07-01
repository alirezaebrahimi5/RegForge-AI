# M1 Plan — RegForge AI Core Loop

**Date:** 2026-06-26  
**Goal:** Migrate the AI Studio prototype (`old/`) into a standard monorepo and ship the MVP compliance loop.

## Context

The repository previously contained **HireLoop** (AI hiring interviews). The product
pivot is **RegForge AI** — EU AI Act compliance automation. The AI Studio prototype in
`old/frontend` validated the UX: classification wizard, doc generator, repo scanner,
and prompt guardrails.

## Architecture

```
regforge-ai/
├── backend/          FastAPI — Gemini-powered compliance API
├── frontend/         Next.js 15 — RegForge workspace UI
├── docs/project/     CHARTER, BACKLOG, BOARD
├── docs/plans/       milestone plans
├── docker-compose.yml
└── PRODUCT.md
```

**Stack:** FastAPI + httpx (Gemini REST) · Next.js 15 + Tailwind 3 · Docker

## M1 deliverables

1. **Backend** — four compliance endpoints + health, env-based config, model fallback.
2. **Frontend** — port all prototype components; API via `NEXT_PUBLIC_API_URL`.
3. **State** — localStorage for projects/docs (same as prototype).
4. **DevOps** — simplified docker-compose (no Postgres/Redis in M1).
5. **Docs** — replace HireLoop docs with RegForge charter, backlog, board, plans.
6. **Cleanup** — remove HireLoop source and `old/` directory.

## Verification

```bash
# Backend
cd backend && pip install -e ".[dev]" && pytest -q && ruff check src tests

# Frontend
cd frontend && npm install && npm run typecheck && npm run build

# Docker
docker compose up --build
```

## Next (M2)

Postgres persistence, auth/RBAC, GitHub App, audit trail. See M2 plan.
