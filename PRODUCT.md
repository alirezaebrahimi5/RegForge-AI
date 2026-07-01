# Product Vision — RegForge AI

**Developer-first EU AI Act compliance automation for high-risk AI systems.**

RegForge AI helps mid-market SaaS and AI teams classify systems under the EU AI Act,
generate Annex IV technical documentation, scan codebases for compliance gaps, and
harden prompts with regulatory guardrails — before the August 2026 high-risk deadline.

## Problem

The EU AI Act mandates risk management, data governance, technical documentation,
transparency, human oversight, and ongoing monitoring for high-risk AI (Annex III).
Manual compliance via spreadsheets and lawyers is slow, expensive, and error-prone.

## Solution

A compliance OS that integrates with engineering workflows:

- **Upload → Classify → Generate** core loop (MVP)
- LLM + regulatory prompt engine for classification and document drafting
- Repo/code scanning for transparency, logging, bias, and oversight gaps
- Prompt guardrails aligned to Articles 13–15

## Wedge

Start with **employment/hiring AI and general Annex III high-risk systems** (founder
domain expertise), then expand to credit, education, and infrastructure verticals.

## Milestones

- **M1 (built):** classification wizard, doc generator, repo scanner, prompt guardrails, dashboard, FastAPI + Next.js, Docker.
- **M2 (built):** Postgres persistence, JWT auth/RBAC, org-scoped projects, GitHub webhook seam, audit vault with Markdown/PDF export, localStorage import.
- **M3 (built):** continuous monitoring agent (drift alerts), conformity assessment workflows, GitHub OAuth.
- **M4 (built):** Stripe-ready billing with plan limits, CI/CD API keys, multi-framework packs (ISO 42001, NIST AI RMF).

See `docs/project/CHARTER.md`, `docs/project/BACKLOG.md`, `docs/project/BOARD.md`.
