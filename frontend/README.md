# RegForge Frontend

Next.js 15 workspace for RegForge AI — EU AI Act compliance automation.

## Run

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Point `NEXT_PUBLIC_API_URL` at the RegForge API (default `http://localhost:8000/api`).

## Features (MVP)

- **Dashboard** — project inventory, compliance metrics, regulatory reference
- **System Classifier** — wizard-driven EU AI Act risk classification
- **Technical Doc Gen** — Annex IV dossiers, model cards, risk assessments
- **Compliance Scanner** — upload code/prompts for gap analysis
- **Prompt Guardrails** — EU AI Act-aligned prompt enhancement

Project and document state syncs to Postgres when signed in (M2). Unsigned users keep data in browser `localStorage`.
