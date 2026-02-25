# Database schema (db:push)

The API uses Drizzle ORM with PostgreSQL. Schema is defined in `src/schema/`.

## Running db:push

From `packages/api`:

```bash
pnpm db:push
```

Requires `DATABASE_URL` in `.dev.vars` (copy from `.dev.vars.example`).

When prompted:
- **Unique constraints** (e.g. `store_product_slug_unique`): Choose **"No, add the constraint without truncating the table"**
- **Data-loss warning**: If you see one, choose **"No, abort"** and report it

## Local PostgreSQL

Use Docker: `docker-compose up -d db` (port 5432).
