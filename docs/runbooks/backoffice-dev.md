# Backoffice Dev — Runbook

## Backend (Django)

- Install deps: `poetry install`
- Start Postgres: `docker compose up -d` (if using compose)
- Migrate: `poetry run python manage.py migrate`
- Run server: `poetry run python manage.py runserver`

## Auth check endpoint

- http://127.0.0.1:8000/bo/api/me/

Expected:

- 401 if logged out
- 403 if logged in but not staff
- 200 if staff

## Frontend (Next.js backoffice)

From `/backoffice`:

- Install: `pnpm install`
- Run dev: `pnpm dev`

Open: http://127.0.0.1:3000

**Tip:** Use `127.0.0.1` consistently for both apps to reduce cookie/SameSite weirdness.
