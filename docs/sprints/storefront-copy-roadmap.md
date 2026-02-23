# Storefront copy — roadmap

Reference: plan **Storefront copy — Back Office Tab** (storefront_copy_bo_tab).

## Goal

A dedicated back office tab (**Content**) where staff can edit headings, labels, CTAs, and other text shown on the storefront. Copy is stored in the backend and rendered by the storefront so changes take effect without code deploys.

## Phase status

| Phase | Focus | Status |
|-------|--------|--------|
| **P0** | Backend + BO shell + Home only | Done |
| **P1** | All areas + storefront integration | Done |
| **P2** | UX polish (search, view links, list fields) | Done |

## P0 — Done

- **Backend:** `StorefrontCopy` model (key, value, updated_at); GET/PATCH `/bo/api/storefront-copy/` with optional `?area=`; default copy for Home (Hero, Value section, Newsletter).
- **BO:** Nav "Content" (`/content`), area selector, Home sections (Hero, Value section, Newsletter) with labeled inputs and Save.

## P1 — Done

- **BO:** Areas: Home, Footer & Nav, Shop, Cart & Checkout, Builder, Account, Global; section cards and fields for Home and Footer.
- **Backend:** Public `GET /api/storefront-copy/` (store API) returning merged key-value.
- **Storefront:** Copy fetch on load, `CopyProvider`, `useCopy(key, fallback)`; Hero, ValueSection, Newsletter, Footer wired to use copy with fallback.

## P2 — Done

- **BO:** Search box (filter by label or value); "View storefront" link at top; per-section "View on site" links.
- **BO:** List-type copy (e.g. value-section bullets, footer links) as textarea (one line per item) where applicable.

## Key files

- **Backend:** `bo/models.py` (StorefrontCopy), `bo/storefront_copy_defaults.py`, `bo/storefront_copy_utils.py`, `bo/views.py` (storefront_copy_list_or_patch), `store/api_views.py` (api_storefront_copy), `store/api_urls.py`.
- **BO:** `backoffice/src/lib/routes.ts`, `backoffice/src/lib/content.ts`, `backoffice/src/app/(bo)/content/page.tsx`.
- **Storefront:** `storefront/src/lib/api.ts` (fetchStorefrontCopy), `storefront/src/hooks/useCopy.tsx`, `storefront/src/app/layout.tsx`, `storefront/src/features/home/Hero.tsx`, `ValueSection.tsx`, `Newsletter.tsx`, `storefront/src/components/Footer.tsx`.
