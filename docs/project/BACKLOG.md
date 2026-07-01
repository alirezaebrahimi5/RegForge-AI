# RegForge AI — Backlog

## Epic A — Classification

- **A1** As a compliance lead, I can run a wizard to describe my AI system and get an EU AI Act risk classification with cited rationale.
  - AC: risk level, Annex III category, requirements list, mitigations, risk score.
- **A2** As a user, I can start from sector templates (employment, credit, healthcare, chatbot).

## Epic B — Documentation

- **B1** As a compliance lead, I can generate Annex IV technical documentation from a classified project.
- **B2** As a compliance lead, I can generate model cards, risk assessments, and human oversight frameworks.
- **B3** As a user, I can view and copy generated Markdown documents.

## Epic C — Repo & Prompt Audit

- **C1** As an engineer, I can upload code/prompt files and receive a compliance score with severity-ranked issues.
- **C2** As an engineer, I can enhance raw prompt templates with EU AI Act guardrails.

## Epic D — Dashboard & Inventory

- **D1** As a user, I see all assessed systems with risk badges and scan scores.
- **D2** As a user, I can drill into project details and navigate to doc gen or re-scan.
- **D3** Dashboard shows regulatory article reference and aggregate metrics.

## Epic E — Platform (M2+)

- **E1** Postgres persistence replacing localStorage.
- **E2** Auth + RBAC (compliance officer, engineer, admin).
- **E3** GitHub App: repo sync and PR compliance checks.
- **E4** Append-only audit trail and PDF export.
- **E5** Continuous monitoring agent for drift and new risks.
