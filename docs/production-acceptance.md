# Production acceptance — unified storefront

**Date:** 2026-07-03  
**Status:** Accepted (automated checks green)

## Deployments

| Worker | Version | Notes |
|--------|---------|-------|
| `hi-seas-lures-api` | Deployed with unified CORS | Removed `hi-seas-backoffice.*` origin |
| `hi-seas-storefront` | Deployed with `/bo` routes | `NEXT_PUBLIC_BACKOFFICE_URL=https://hi-seaslures.com/bo` |

## Automated checks (production)

Target: `https://hi-seaslures.com`

```
pnpm exec playwright test e2e/production-acceptance.spec.ts
```

| Test | Result |
|------|--------|
| Homepage loads | Pass |
| `/shop` catalog | Pass |
| `/bo/login` unified back office | Pass |
| `/bo/bank` → `/bo/finance/bank` | Pass |
| `/products` → `/shop` | Pass |

## Manual follow-up

1. **Redirect** `bo.hi-seaslures.com` → `https://hi-seaslures.com/bo` (Cloudflare Redirect Rule)
2. **Retire** `hi-seas-backoffice` worker after redirect is live
3. **Authenticated regression:** set `BO_TEST_EMAIL` / `BO_TEST_PASSWORD` and run `e2e/bo-authenticated.spec.ts` against prod or local

## Verify locally before next deploy

```powershell
.\scripts\verify-unified-milestone.ps1
.\scripts\production-cutover.ps1 -SkipVerify -SkipApi   # storefront only
```
