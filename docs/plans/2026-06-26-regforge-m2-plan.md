# M2 Plan — RegForge AI Persistence & Integrations

**Date:** 2026-06-26  
**Goal:** Move from browser-only MVP to a multi-user, auditable compliance platform.

## Phase 6 — Data layer

- Postgres + SQLAlchemy 2.0 async
- Models: `Organization`, `User`, `Project`, `GeneratedDoc`, `ScanRun`, `AuditEvent`
- Alembic migrations; retire localStorage as source of truth
- Migrate existing localStorage export/import for early adopters

## Phase 7 — Auth & RBAC

- Register/login with JWT access + refresh tokens
- Roles: `admin`, `compliance_officer`, `engineer`
- Org-scoped projects and documents

## Phase 8 — GitHub integration

- GitHub App for repo access
- Webhook on push → trigger `/api/scan-repo`
- PR check comment with compliance score + critical findings

## Phase 9 — Audit vault

- Append-only audit log for classifications, doc generations, scans
- PDF/Markdown bundle export for external auditors
- Optional zero-retention mode for sensitive model artifacts

## Success criteria

- Multi-user org can share project inventory in Postgres.
- GitHub-connected repo auto-scans on push.
- Full audit trail exportable as PDF.

## Dependencies

M1 core loop complete (this repo). Legal review of generated doc disclaimers before GA.
