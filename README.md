# HI Seas Lures

Full-stack e-commerce: unified Next.js storefront (public site + staff back office at `/bo`), Cloudflare Workers API (Hono + Drizzle + Neon).

## Structure

- `storefront/` — Next.js app: customer storefront **and** staff back office at `/bo`
- `packages/api/` — Cloudflare Workers API (Hono, Drizzle, Neon)
- `packages/shared/` — Shared utilities
- `backoffice/` — **Legacy** standalone staff app (deprecated; kept for reference during cutover)

## Local development

```powershell
# From repo root (API + storefront; back office at http://localhost:3001/bo)
.\start_project.ps1 -SkipMigrate

# Or manually:
cd packages/api && pnpm dev          # http://localhost:8787
cd storefront && pnpm dev            # http://localhost:3001, /bo for staff
```

Set in `storefront/.env.local`:

- `NEXT_PUBLIC_API_URL=http://localhost:8787`
- `AUTH_SECRET=` (same as `packages/api/.dev.vars`)

## AtlasFront

The storefront uses `@atlasfront/core` for shared design tokens and CSS. The package is linked locally via `storefront/package.json`; ensure `F:/Frameworks/AtlasFront` exists on your machine or adjust the link for CI.

## Deploy

See [docs/deployment/PRODUCTION-DEPLOYMENT-GUIDE.md](docs/deployment/PRODUCTION-DEPLOYMENT-GUIDE.md). Production ships **one storefront worker**; staff use `https://hi-seaslures.com/bo`.
