# HI Seas Lures — Storefront

Unified Next.js app: **public storefront** + **staff back office at `/bo`**.

## Dev

```powershell
cd packages/api && pnpm dev    # http://localhost:8787
cd storefront && pnpm dev        # http://localhost:3001
```

Staff: **http://localhost:3001/bo/login**

`.env.local`:

- `NEXT_PUBLIC_API_URL=http://localhost:8787`
- `AUTH_SECRET=` (match `packages/api/.dev.vars`)

Or from repo root: `.\start_project.ps1 -SkipMigrate`

## Scripts

| Command | Purpose |
|---------|---------|
| `pnpm dev` | Dev server (port 3001) |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint |
| `pnpm deploy` | Cloudflare Workers (OpenNext) |
| `pnpm test:e2e` | Playwright smoke tests for `/bo` |

## AtlasFront

`@atlasfront/core` is linked from `F:/Frameworks/AtlasFront` for shared CSS/tokens. Adjust the link in `package.json` on machines where that path differs.

## Legacy

The standalone `backoffice/` app is deprecated. Do not deploy it for new environments.
