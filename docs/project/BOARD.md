# RegForge AI — Board

Single source of truth during build. `[x]` = done.

## M1 — Core Loop

- [x] T001–T043 MVP compliance loop, frontend, docker, docs

**M1 complete.**

---

## M2 — Persistence & Integrations

- [x] T100–T133 Postgres, auth, GitHub webhook, audit vault, frontend sync

**M2 complete.**

---

## M3 — Monitoring & Conformity

### Phase 10 — Continuous monitoring
- [x] T200 MonitorConfig + MonitorAlert models and drift detection
- [x] T201 Background scheduler + manual check API
- [x] T202 Frontend Drift Monitor tab with alerts

### Phase 11 — Conformity workflows
- [x] T210 ConformityAssessment model + Article 9–15 checklist
- [x] T211 Submit/review workflow with RBAC
- [x] T212 Frontend Conformity Workflow tab

### Phase 12 — GitHub OAuth
- [x] T220 OAuth authorize/callback endpoints
- [x] T221 Settings UI: Connect with GitHub + mock fallback
- [x] T222 Alembic revision `0002_m3_monitoring_conformity`

### Phase 13 — Verify
- [x] T230 Backend 8 tests green; frontend build pass
- [x] T231 M3 plan + BOARD updated

## Status

**M3 complete.** Continuous monitoring agent, conformity assessment workflows, and GitHub OAuth
shipped with frontend tabs and Alembic migration.

---

## M4 — GTM & Enterprise

### Phase 14 — Billing
- [x] T300 Stripe billing, usage tracking, plan limits (402)
- [x] T301 `/billing` frontend + mock checkout

### Phase 15 — API keys & frameworks
- [x] T301 Public API keys (`rf_live_*`) with `X-API-Key` auth
- [x] T302 Multi-framework packs (ISO 42001, NIST AI RMF)
- [x] T303 Settings UI: API keys + framework selector
- [x] T304 Alembic revision `0003_m4_billing_api_keys`

### Phase 16 — Verify
- [x] T310 Backend tests (M4 suite); frontend build pass
- [x] T311 M4 plan + BOARD updated

## Status

**M4 complete.** Stripe-ready billing with mock fallback, CI/CD API keys, and merged
multi-framework conformity checklists.

See `docs/plans/2026-06-26-regforge-m4-plan.md`.
