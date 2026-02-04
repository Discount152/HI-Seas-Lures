# Sprint 0/1 Plan — Backoffice foundation

## Goals

- Next.js backoffice shell exists (TS + Tailwind + App Router).
- Django staff-only endpoint GET `/bo/api/me/`.
- Dev CORS/CSRF configured for Next dev server origins.
- Wiki.js local docs stack + `/docs` structure.
- GitHub Projects workflow documented; seed issue templates and suggested issues.

## Definition of Done

- GET `/bo/api/me/` returns correct 401/403/200 JSON.
- Backoffice shows gated shell (staff-only) and placeholder pages.
- `docker compose -f docker-compose.wikijs.yml up -d` serves Wiki.js on :3001.
- Docs present + issue templates added.
