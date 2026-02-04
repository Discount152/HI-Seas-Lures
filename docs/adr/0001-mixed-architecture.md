# ADR 0001: Mixed architecture (Django storefront + Next backoffice)

## Status

Accepted (Feb 2026)

## Context

- Storefront is stable and server-rendered in Django templates.
- Admin experience needs a premium UX without destabilizing storefront.

## Decision

- Keep Django as backend + source of truth.
- Keep Django template storefront for now.
- Build a custom Next.js backoffice first.
- Optionally migrate storefront later once backoffice is stable.

## Consequences

- Two frontends in repo (Django templates + Next app).
- CORS/CSRF required for authenticated backoffice requests in dev.
- Backend API surface should evolve behind `/bo/api/*` first.
