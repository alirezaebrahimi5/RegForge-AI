# RegForge AI — Project Charter

## Vision

Developer-first SaaS that automates EU AI Act classification, documentation, audits,
and monitoring for high-risk AI systems — starting with employment AI and expanding
to all Annex III categories.

## MVP scope (M1 — this milestone)

- AI system onboarding & classification (Annex III / Article 5 / Article 52).
- Automated Annex IV, model card, risk assessment, and human oversight doc generation.
- Code/prompt compliance scanner with severity-ranked findings.
- Prompt guardrail enhancer for transparency and safety.
- Dashboard with project inventory, metrics, and regulatory reference.
- FastAPI backend + Next.js frontend + Docker Compose.
- Browser localStorage for project state (no auth in M1).

## Out of scope (later)

- GitHub/GitLab App integration and PR checks (M2).
- Postgres persistence, RBAC, audit vault (M2).
- Continuous monitoring agents and drift alerts (M3).
- Conformity assessment workflows and EU database registration (M3).
- Multi-framework (GDPR bundle, SOC 2, ISO 42001) (M4).

## Risks & mitigations

| Risk | Mitigation |
|------|-----------|
| Regulatory accuracy | Cite Articles in outputs; human review gate; lawyer disclaimer |
| LLM cost / outages | Model fallback chain; caching planned M2 |
| Data sensitivity | Optional zero-retention mode; EU hosting planned |
| Scope creep | MVP core loop only; defer enterprise features |

## Success criteria (M1)

- End-to-end: classify system → generate doc → scan repo → enhance prompt.
- Backend tests green offline (validation + health).
- Frontend typecheck + production build pass.
- Docker Compose brings up api + web.

## Milestones

- **M1 — Core loop (this build):** backend + frontend + docker + docs.
- M2 — Trust & persistence: auth, Postgres, GitHub, audit trail.
- M3 — Moat: monitoring agent, inventory, conformity workflows.
- M4 — GTM: billing, enterprise, API, multi-framework.
