# Production hardening plan

**Date:** 2026-06-26  
**Scope:** Security & ops (excludes Stripe setup, secret management runbooks, plan catalog changes)

## Implemented

| Item | Behavior |
|------|----------|
| Production mode | `REGFORGE_ENVIRONMENT=production` toggles strict defaults |
| Demo account | Disabled in production (`demo_enabled` property) |
| Mock GitHub | Blocked in production |
| Mock billing upgrade | Blocked in production (`POST /billing/mock-upgrade`) |
| Compliance auth | JWT or `X-API-Key` required on `/api/classify`, `/generate-docs`, `/scan-repo`, `/enhance-prompt` |
| Rate limits | 20/min auth, 60/min compliance (in-memory, single instance) |
| Health | `/api/health/ready` runs `SELECT 1` against Postgres/SQLite |
| Middleware | `X-Request-ID`, security headers, HSTS in production |
| Startup | Fails if default `REGFORGE_SECRET_KEY` in production |

## Still manual (out of scope for this pass)

- Stripe webhook signature verification
- Managed secrets vault / rotation
- Redis rate limiting for multi-replica deploys
- httpOnly cookie auth (replace localStorage JWT)
- Email verification & password reset
- Centralized logging (Datadog, etc.) and Sentry
- Postgres backups & restore drills
- TLS termination at load balancer
- Legal pages (Terms, Privacy, DPA)

## Verify

```bash
cd backend && pytest tests/test_hardening.py -q
REGFORGE_ENVIRONMENT=production REGFORGE_SECRET_KEY=$(openssl rand -hex 32) \
  uvicorn app.main:app --app-dir src
```
