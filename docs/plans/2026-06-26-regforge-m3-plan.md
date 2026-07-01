# M3 Plan — RegForge AI Monitoring & Conformity

**Date:** 2026-06-26  
**Goal:** Ship continuous compliance monitoring, conformity assessment workflows, and real GitHub OAuth.

## Deliverables

### T200 — Continuous monitoring agent
- `MonitorConfig` per project with baseline risk/scan scores and interval
- `MonitorAlert` records on drift (≥10 warning, ≥20 critical)
- Background scheduler runs due checks every 5 minutes
- API: configure, manual check, list/acknowledge alerts
- Frontend: **Drift Monitor** tab

### T201 — Conformity assessment workflows
- `ConformityAssessment` with Article 9–15 + Annex VI checklist
- States: draft → in_review → approved | rejected
- API: start, update steps, submit, review (compliance_officer+)
- Frontend: **Conformity Workflow** tab

### T202 — GitHub OAuth
- OAuth authorize + callback with JWT state
- Token exchange via GitHub API; stores `auth_method=oauth`
- Mock connect retained when OAuth not configured
- Settings: **Connect with GitHub** button

## Verification

```bash
cd backend && pytest -q && ruff check src tests
cd frontend && npm run typecheck && npm run build
alembic upgrade head
```

## Next (M4)

Billing, enterprise API, multi-framework expansion.
