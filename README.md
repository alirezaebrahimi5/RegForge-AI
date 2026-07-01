<div align="center">

# RegForge AI

**Developer-first EU AI Act compliance automation for high-risk AI systems.**

Classify under Annex III · Generate Annex IV documentation · Scan codebases · Harden prompts · Run conformity workflows

<br />

[![EU AI Act](https://img.shields.io/badge/EU%20AI%20Act-Annex%20III%20%26%20IV-indigo?style=for-the-badge)](PRODUCT.md)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](backend/)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js%2015-000?style=for-the-badge&logo=next.js&logoColor=white)](frontend/)
[![Python](https://img.shields.io/badge/Python-3.12+-3776AB?style=for-the-badge&logo=python&logoColor=white)](backend/pyproject.toml)
[![License](https://img.shields.io/badge/License-Proprietary-red?style=for-the-badge)](#license)

[Quick start](#quick-start) · [Screenshots](#screenshots) · [Features](#features) · [Architecture](#architecture) · [Configuration](#configuration) · [Docs](#documentation)

<br />

![RegForge AI — Compliance OS for high-risk AI systems](./docs/assets/landing-hero.png)

</div>

---

## Overview

**RegForge AI** is a compliance OS built for engineering teams facing the **August 2026 EU AI Act high-risk deadline**. Instead of spreadsheets and static legal PDFs, RegForge puts classification, documentation, scanning, and conformity assessment in the same workspace your developers already use.

| | |
|---|---|
| **Problem** | High-risk AI systems must meet risk management, data governance, technical documentation, transparency, human oversight, and ongoing monitoring requirements under the EU AI Act. |
| **Solution** | An integrated **Upload → Classify → Generate → Scan → Assess → Monitor** loop powered by Gemini, with Postgres persistence, audit trails, and CI/CD API keys. |
| **Audience** | Mid-market SaaS and AI product teams shipping Annex III systems — hiring AI, critical infrastructure, credit, education, and more. |

---

## Screenshots

> **Try it locally:** open [http://localhost:3000/app](http://localhost:3000/app) after starting the stack below, or use the seeded **demo account** on the login page.

### Compliance dashboard

Portfolio view, readiness scores, Annex III risk badges, and Articles 9–12 statutory checklist.

![RegForge compliance dashboard with project inventory and statutory checklist](./docs/assets/workspace-dashboard.png)

### Compliance scanner

Static audit of source code and prompts against EU AI Act Articles 9–15 — flags logging gaps and transparency omissions.

![RegForge compliance scanner auditing source code for EU AI Act gaps](./docs/assets/workspace-scanner.png)

### Conformity workflow

Annex VI assessment with checklist tracking, submit/review flows, and audit trails *(requires sign-in or demo account)*.

![RegForge conformity workflow — Annex VI assessment checklist](./docs/assets/workspace-conformity.png)

### Pricing

Free, Pro, and Enterprise plans with framework packs and usage limits.

![RegForge pricing page with Free, Pro, and Enterprise plans](./docs/assets/pricing.png)

### Login & demo account

One-click demo workspace with Pro plan and sample projects pre-loaded.

![RegForge login page with demo account one-click sign in](./docs/assets/login.png)

---

## Features

### Core compliance modules

| Module | What it does |
|--------|--------------|
| **Compliance Dashboard** | Single pane of glass — risk levels, scan scores, conformity tasks, framework coverage |
| **System Classifier** | Guided wizard maps your AI system to Unacceptable / High-Risk / Limited / Minimal with Annex III rationale |
| **Technical Doc Gen** | Annex IV dossier builder — system description, training data, metrics, oversight procedures |
| **Compliance Scanner** | Upload source files or paste prompts; flags logging gaps, bias issues, transparency omissions |
| **Prompt Guardrails** | Harden system prompts for Articles 13–15 — detect over-autonomy and missing disclaimers |
| **Drift Monitor** *(Pro)* | Background scheduler watches baselines for classification drift and scan regressions |
| **Conformity Workflow** | Articles 9–15 checklist with submit/review flows and full audit trail |

### Platform capabilities

- **Local mode** — use without an account; data stays in the browser until you sign in
- **Postgres persistence** — org-scoped projects, documents, and audit logs synced to the cloud
- **Team RBAC** — admin, compliance officer, and engineer roles
- **GitHub integration** — OAuth connect and webhook ingestion (mock mode in dev)
- **API keys for CI/CD** — `X-API-Key: rf_live_…` on compliance endpoints with usage metering
- **Multi-framework packs** — EU AI Act, ISO/IEC 42001, NIST AI RMF merged into checklists *(Pro+)*
- **Audit vault** — immutable event log with Markdown/PDF export
- **Stripe-ready billing** — mock checkout in dev; live Stripe with two env vars in production

### Supported frameworks

| Framework | Plans | Coverage |
|-----------|-------|----------|
| EU AI Act | All | Classification, Annex IV, Articles 9–15, Article 52 transparency |
| ISO/IEC 42001 | Pro & Enterprise | AI management system controls in conformity checklists |
| NIST AI RMF | Pro & Enterprise | Govern / Map / Measure / Manage mapped to project evidence |

---

## Architecture

```mermaid
flowchart LR
  subgraph Client
    Web["Next.js 15<br/>Marketing + Workspace"]
  end

  subgraph API["FastAPI Backend"]
    Auth["Auth & RBAC"]
    Compliance["Compliance Engine<br/>(Gemini)"]
    Monitor["Drift Scheduler"]
    Audit["Audit Vault"]
  end

  subgraph Data
    DB[("PostgreSQL<br/>or SQLite")]
  end

  subgraph External
    Gemini["Google Gemini"]
    GitHub["GitHub OAuth"]
    Stripe["Stripe Billing"]
  end

  Web -->|REST / JWT| Auth
  Web --> Compliance
  Auth --> DB
  Compliance --> Gemini
  Compliance --> DB
  Monitor --> DB
  Audit --> DB
  Auth --> GitHub
  Auth --> Stripe
```

| Layer | Stack |
|-------|-------|
| **Frontend** | Next.js 15, React 19, Tailwind CSS, Motion |
| **Backend** | FastAPI, SQLAlchemy 2 (async), Alembic, Pydantic v2 |
| **AI** | Google Gemini (classification, docs, scan, guardrails) |
| **Database** | PostgreSQL 16 (Docker) or SQLite (local dev) |
| **Infra** | Docker Compose, GitHub Actions CI |

---

## Quick start

### Prerequisites

- **Python 3.12+**
- **Node.js 20+**
- **Google Gemini API key** — required for AI-powered actions ([get one here](https://aistudio.google.com/apikey))

### Option A — Local development (fastest)

**1. Backend**

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -e ".[dev]"
cp .env.example .env                                 # set REGFORGE_GEMINI_API_KEY
uvicorn app.main:app --reload --app-dir src
```

API runs at **http://localhost:8000** · OpenAPI docs at **http://localhost:8000/docs**

**2. Frontend** *(new terminal)*

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open **http://localhost:3000** (landing) · workspace at **http://localhost:3000/app**

### Option B — Docker (with Postgres)

```bash
export REGFORGE_GEMINI_API_KEY=your-key
export REGFORGE_SECRET_KEY=$(openssl rand -hex 32)
docker compose up --build
```

| Service | URL | Purpose |
|---------|-----|---------|
| **Web** | http://localhost:3000 | Marketing landing |
| **Workspace** | http://localhost:3000/app | RegForge compliance OS |
| **Pricing** | http://localhost:3000/pricing | Plans & comparison |
| **API** | http://localhost:8000/api | Backend REST API |
| **API Docs** | http://localhost:8000/docs | Swagger UI |
| **Dozzle** | http://localhost:8888 | Container log viewer |
| **Adminer** | http://localhost:8080 | Postgres UI (`db` / `regforge` / `regforge`) |
| **Platform Admin** | http://localhost:3000/admin | App management |

After first pull with Postgres, run migrations:

```bash
cd backend && alembic upgrade head
```

---

## Dev accounts

Seeded automatically on startup when `REGFORGE_ENVIRONMENT=development`:

| Account | Email | Password | Purpose |
|---------|-------|----------|---------|
| Platform admin | `admin@regforge.example` | `admin12345` | `/admin` panel, impersonation |
| Mock user | `user@regforge.example` | `user12345` | Regular dashboard for testing |
| Demo workspace | `demo@regforge.example` | `demo12345` | Pro plan + sample project (one-click login) |

> All dev accounts are **disabled automatically** when `REGFORGE_ENVIRONMENT=production`. See the [login screenshot](#login--demo-account) above.

---

## Configuration

### Backend environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `REGFORGE_GEMINI_API_KEY` | **Yes** (for AI) | Google Gemini API key |
| `REGFORGE_SECRET_KEY` | Production | JWT signing secret — generate with `openssl rand -hex 32` |
| `REGFORGE_ENVIRONMENT` | No | `development` (default) or `production` |
| `REGFORGE_DATABASE_URL` | No | Default: SQLite; Docker uses Postgres |
| `REGFORGE_GITHUB_CLIENT_ID` | No | GitHub OAuth (mock connect works without) |
| `REGFORGE_GITHUB_CLIENT_SECRET` | No | GitHub OAuth secret |
| `REGFORGE_STRIPE_SECRET_KEY` | No | Live Stripe billing (mock checkout without) |
| `REGFORGE_STRIPE_WEBHOOK_SECRET` | No | Stripe webhook verification |
| `REGFORGE_PLATFORM_ADMIN_EMAILS` | No | Comma-separated admin emails for `/admin` |

See [`backend/.env.example`](backend/.env.example) for the full list.

### Frontend environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000/api` | Backend API base URL |

---

## Workflow

```
┌─────────────┐    ┌──────────────┐    ┌─────────────┐    ┌──────────────┐
│  Register   │───▶│   Classify   │───▶│  Document   │───▶│    Scan      │
│  AI system  │    │  Annex III   │    │  Annex IV   │    │  code/prompt │
└─────────────┘    └──────────────┘    └─────────────┘    └──────────────┘
                                                                  │
       ┌──────────────────────────────────────────────────────────┘
       ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│  Conformity  │───▶│   Monitor    │───▶│    Export    │
│ Articles 9–15│    │  drift agent │    │  audit vault │
└──────────────┘    └──────────────┘    └──────────────┘
```

1. **Register & classify** — add an AI system and run the classification wizard
2. **Document & scan** — generate Annex IV docs, scan repos, harden prompts
3. **Assess conformity** — walk Articles 9–15 checklists with compliance officer review
4. **Monitor & export** — enable drift monitoring *(Pro)* and export audit logs as Markdown/PDF

---

## API overview

Authenticated compliance endpoints accept JWT bearer tokens or API keys (`X-API-Key` header).

| Endpoint group | Examples |
|----------------|----------|
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login` |
| **Projects** | `GET /api/projects`, `POST /api/projects` |
| **Compliance** | `POST /api/compliance/classify`, `POST /api/compliance/generate`, `POST /api/compliance/scan` |
| **Conformity** | `GET /api/conformity/{project_id}`, `POST /api/conformity/{project_id}/submit` |
| **Monitoring** | `GET /api/monitoring/{project_id}/alerts` |
| **Billing** | `GET /api/billing/plan`, `POST /api/billing/checkout` |
| **Audit** | `GET /api/audit/export` |

Full interactive docs: **http://localhost:8000/docs**

---

## Repository layout

```
regforge-ai/
├── backend/                 # FastAPI compliance API (Gemini-powered)
│   ├── src/app/
│   │   ├── api/routes/      # REST endpoints
│   │   ├── services/        # Business logic & Gemini client
│   │   └── models/          # SQLAlchemy models
│   ├── migrations/          # Alembic database migrations
│   └── tests/
├── frontend/                # Next.js RegForge workspace
│   └── src/
│       ├── app/             # Pages (landing, app, billing, admin)
│       └── components/      # Workspace UI modules
├── docs/
│   ├── assets/              # README screenshots
│   ├── project/             # Charter, backlog, task board
│   └── plans/               # Milestone plans (M1–M4)
├── docker-compose.yml       # Postgres + API + Web + Dozzle + Adminer
└── PRODUCT.md               # Product vision
```

---

## Development

### Run tests

```bash
# Backend
cd backend && pytest -q && ruff check src tests

# Frontend
cd frontend && npm run typecheck && npm run lint && npm run build
```

CI runs on every push to `main` / `master` — see [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

### Production hardening

Set `REGFORGE_ENVIRONMENT=production` and a strong `REGFORGE_SECRET_KEY` before public deploy. This disables demo/mock integrations, requires auth on AI routes, adds rate limits, DB-aware readiness checks, and security headers.

Details: [`docs/plans/2026-06-26-regforge-production-hardening.md`](docs/plans/2026-06-26-regforge-production-hardening.md)

---

## Milestones

| Milestone | Status | Highlights |
|-----------|--------|------------|
| **M1** | ✅ Built | Classification wizard, doc generator, repo scanner, prompt guardrails, dashboard |
| **M2** | ✅ Built | Postgres persistence, JWT auth/RBAC, audit vault, GitHub webhook seam |
| **M3** | ✅ Built | Drift monitor, conformity workflows, GitHub OAuth |
| **M4** | ✅ Built | Stripe-ready billing, CI/CD API keys, multi-framework packs |

---

## Documentation

| Document | Description |
|----------|-------------|
| [Product vision](PRODUCT.md) | Problem, solution, wedge, and roadmap |
| [Project charter](docs/project/CHARTER.md) | Scope and success criteria |
| [Backlog](docs/project/BACKLOG.md) | Feature backlog |
| [Task board](docs/project/BOARD.md) | Current sprint tasks |
| [M1 plan](docs/plans/2026-06-26-regforge-m1-plan.md) | MVP foundation |
| [M2 plan](docs/plans/2026-06-26-regforge-m2-plan.md) | Auth & persistence |
| [M3 plan](docs/plans/2026-06-26-regforge-m3-plan.md) | Monitoring & conformity |
| [M4 plan](docs/plans/2026-06-26-regforge-m4-plan.md) | Billing & enterprise |
| [Production hardening](docs/plans/2026-06-26-regforge-production-hardening.md) | Deploy checklist |

---

## FAQ

<details>
<summary><strong>Who is RegForge built for?</strong></summary>

Engineering and compliance teams shipping AI products subject to the EU AI Act — especially high-risk systems under Annex III. It is developer-first: classification, docs, and scans live next to your codebase workflow.
</details>

<details>
<summary><strong>Do I need a Google Gemini API key?</strong></summary>

Yes, for live AI classification, document generation, repo scanning, and prompt guardrails. Add `REGFORGE_GEMINI_API_KEY` to your backend environment. Without it, the UI loads but AI-powered actions will error.
</details>

<details>
<summary><strong>Can I try the app without signing up?</strong></summary>

Yes. Local mode works without an account — projects stay in your browser. In development you also get seeded demo, admin, and mock user accounts on the login page.
</details>

<details>
<summary><strong>When is the EU AI Act deadline?</strong></summary>

High-risk AI system obligations under the EU AI Act apply from **August 2026**. RegForge helps you build evidence and documentation ahead of conformity assessment.
</details>

---

## License

Proprietary — all rights reserved.
