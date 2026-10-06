# Unified storefront milestone (public + `/bo`)

## Problem

Staff back office ran as a separate Next.js app (`backoffice/` on port 3000 / `hi-seas-backoffice` worker) while the storefront was a second deploy. Milestone: one storefront app with BO at `/bo`, same Workers API, production parity.

## Root cause / prior gaps

- Bulk port existed but auth lacked ticket SSO, production env still pointed `NEXT_PUBLIC_BACKOFFICE_URL` at legacy domain, shop had duplicate `/products` catalog, limited page pagination didn’t match 3×5 spec.

## Fix

1. **BO** — All routes under `storefront/src/app/bo/`; libs/components under `storefront/src/bo/`; `scripts/port-bo-milestone.mjs` for re-sync (avoid overwriting `bo/layout.tsx`, `(secure)/layout.tsx`, `(auth)/login`).
2. **Auth** — `storefront/src/auth.ts` supports ticket SSO + `staffOnly` for `/bo` login; profile “Go to Back Office” uses same-origin `/bo/auto-login`.
3. **Deploy** — Single worker (`storefront/wrangler.jsonc`): `NEXT_PUBLIC_STOREFRONT_URL`, `NEXT_PUBLIC_BACKOFFICE_URL=https://hi-seaslures.com/bo`.
4. **Shop** — `/shop` canonical; `/products` → `/shop` redirect; shape cards + featured row on shop landing.
5. **Limited** — API `PER_PAGE = 15`; low-stock badge; copy keys in `storefront-copy-defaults.ts`.
6. **Dev** — `start_project.ps1` starts API + storefront only; BO at `http://localhost:3001/bo`.

## Verify

```powershell
# Full pipeline (API tests, typecheck, lint, build, e2e)
.\scripts\verify-unified-milestone.ps1

# Production deploy + acceptance (requires wrangler login)
.\scripts\production-cutover.ps1
```

See [docs/production-acceptance.md](../production-acceptance.md) for production sign-off checklist.

## Dev server 500 / missing chunk (e.g. `./241.js`)

`next dev` and `next build` both write to `.next`. Running a production build while dev is still running corrupts the cache.

Fix: stop dev, delete `.next`, restart:

```powershell
cd storefront
pnpm dev:clean
```
