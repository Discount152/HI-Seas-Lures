# Django Cleanup Checklist (Phase 5.3)

Backend has been fully migrated to Cloudflare Workers + Hono + Drizzle. Django is no longer used.

## Removed

- [x] `store/` — Django store app (models, views, API, migrations)
- [x] `bo/` — Django backoffice app (models, views, API, migrations)
- [x] `config/` — Django settings, URLs, WSGI/ASGI
- [x] `manage.py` — Django CLI
- [x] `pyproject.toml` — Poetry/Python deps
- [x] `poetry.lock` — Poetry lockfile
- [x] `requirements.txt` — Python requirements

## Preserved

- `packages/api/` — Hono Workers API (replacement backend)
- `packages/api/drizzle.config.ts` — Drizzle schema (derived from Django models)
- Database: Neon Postgres (same DB, now accessed via Drizzle)

## Rollback

If rollback is needed, restore from git history before this cleanup.
