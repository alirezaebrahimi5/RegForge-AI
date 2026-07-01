# RegForge AI API

FastAPI service for EU AI Act compliance automation. Source under `src/app`.

## Layout

```
src/app/
  main.py              # app factory, CORS, lifespan
  core/                # config, logging
  db/                  # async engine/session, Base
  models/              # Organization, User, Project, GeneratedDoc, ScanRun, AuditEvent
  schemas/             # Pydantic request/response models
  services/            # Gemini, auth, audit, GitHub
  api/routes/          # health, auth, compliance, projects, audit, github, import
tests/                 # pytest (httpx ASGI), runs offline
migrations/            # Alembic revisions
```

## Run

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev,postgres]"
cp .env.example .env   # set REGFORGE_GEMINI_API_KEY for live AI calls
uvicorn app.main:app --reload --app-dir src
pytest -q
ruff check src tests
```

## Migrations (Alembic)

```bash
alembic upgrade head
alembic revision --autogenerate -m "msg"
```

Set `REGFORGE_AUTO_CREATE_TABLES=false` in production and rely on migrations.

## Key endpoints

### Auth
- `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/refresh` · `GET /api/auth/me`

### Compliance (stateless AI)
- `POST /api/classify` · `POST /api/generate-docs` · `POST /api/scan-repo` · `POST /api/enhance-prompt`

### Persistence (auth required)
- `GET/POST /api/projects` · `PATCH/DELETE /api/projects/{id}`
- `GET/POST /api/projects/{id}/docs`
- `GET /api/audit` · `GET /api/audit/export?format=markdown|pdf`
- `POST /api/import/local` — migrate browser localStorage data

### Integrations
- `GET/POST/DELETE /api/integrations/github` · `POST /api/integrations/github/webhook`

## Roles

- `admin` — full access
- `compliance_officer` — projects, audit export, GitHub, org settings
- `engineer` — projects and scans (no audit export)
