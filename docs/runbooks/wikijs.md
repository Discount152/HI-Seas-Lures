# Wiki.js (local docs) — Runbook

## Start

From repo root:

```bash
docker compose -f docker-compose.wikijs.yml up -d
```

Open: http://localhost:3001

## Stop

```bash
docker compose -f docker-compose.wikijs.yml down
```

## Reset (danger)

This wipes Wiki data:

```bash
docker compose -f docker-compose.wikijs.yml down -v
```

## Notes

- This compose uses its own Postgres service and persistent volumes.
- Keep this separate from the app Postgres to avoid collisions.
