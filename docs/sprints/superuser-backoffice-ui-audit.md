# Superuser back office UI — audit (post–incident)

Audit against the agreed plan. **Do not edit the plan file.**

## In place (no rework)

| Item | Location | Status |
|------|----------|--------|
| Backoffice URL helpers | `backoffice/src/lib/django.ts` | `backofficeBaseUrl()` and `djangoLoginUrl()` exist |
| Django redirect allowlist | `config/account_adapter.py` | `CustomAccountAdapter` with `is_safe_url` override |
| Django settings | `config/settings.py` | `ACCOUNT_ADAPTER`, `REDIRECT_ALLOWED_ORIGINS` set |
| Store auth API | `store/api_views.py` | `api_auth_me` and `api_auth_login` return `is_staff`, `is_superuser` |

## Missing / reverted (needs re-implementation)

| # | Plan item | What’s wrong | Files to fix |
|---|-----------|--------------|--------------|
| 1 | Backoffice: use `next` in login URL | Login links still built without `next` (staff land on Django home after login) | `backoffice/src/app/(public)/login/page.tsx`, `backoffice/src/components/bo/MeGate.tsx`, `backoffice/src/components/bo/Topbar.tsx` |
| 2 | Storefront: AuthUser + profile CTA | `AuthUser` has no `is_staff`/`is_superuser`; profile has no “Go to Back Office” CTA; no backoffice URL helper | `storefront/src/lib/api.ts`, `storefront/src/lib/django.ts`, `storefront/src/app/account/profile/page.tsx` |

## Action list (completed)

1. **Backoffice** — In login page, MeGate, and Topbar: switch to `djangoLoginUrl()` instead of `${djangoBaseUrl()}/accounts/login/`. — **Done**
2. **Storefront** — Add `is_staff` and `is_superuser` to `AuthUser` in `api.ts`. — **Done**
3. **Storefront** — Add `backofficeBaseUrl()` in `storefront/src/lib/django.ts`. — **Done**
4. **Storefront** — On profile page, if `user?.is_superuser`, show “Go to Back Office” CTA linking to backoffice dashboard. — **Done**
