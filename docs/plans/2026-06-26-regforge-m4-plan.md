# M4 — GTM & Enterprise

**Date:** 2026-06-26  
**Version:** 0.4.0

## Goals

- Stripe billing with plan limits (mock checkout when Stripe is unset)
- Org-scoped API keys for CI/CD (`X-API-Key`)
- Multi-framework packs: EU AI Act, ISO/IEC 42001, NIST AI RMF

## Backend

| Area | Deliverable |
|------|-------------|
| Models | `Subscription`, `OrgUsage`, `ApiKey`, `Organization.active_frameworks` |
| Services | `billing.py`, `api_keys.py`, `framework_packs.py` |
| Routes | `/api/billing/*`, `/api/api-keys/*`, `/api/frameworks/*` |
| Auth | JWT + `X-API-Key` via `AuthContext` in `deps.py` |
| Limits | 402 on project/API/scan overage when authenticated |
| Migration | `0003_m4_billing_api_keys` |

## Frontend

- `/billing` — plans, usage meters, mock/Stripe checkout
- Settings — API keys CRUD, framework pack toggles

## Plans

| Plan | Projects | API/mo | Scans/mo | Frameworks |
|------|----------|--------|----------|------------|
| Free | 3 | 20 | 5 | EU AI Act |
| Pro | 25 | 500 | 100 | All three |
| Enterprise | 9999 | 99999 | 99999 | All three |

## Verify

```bash
cd backend && pytest -q && ruff check src tests
cd frontend && npm run typecheck && npm run build
alembic upgrade head
```
