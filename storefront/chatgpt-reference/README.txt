ChatGPT Reference Files
=======================

Copy these files into ChatGPT when requesting incremental layout/UI tweaks.
They enable accurate diffs and consistent edits.

FULL HOMEPAGE HANDOFF (comprehensive):
  docs/sprints/Storefront-UI-and-layout-update-2-9-26.md
  ^ Use this for complete homepage layout spec — hero, sidebar, Shop by Shape,
    navbar, globals.css, image scaling rules, pitfalls, adjust-later items.

Files:
------
  Navbar.tsx          - Full Navbar. Annotated: outer wrapper, inner container,
                        desktop nav row, mobile menu wrapper, shop dropdown.
  api-fetch-and-home.ts - get<T> helper, base URL, headers, fetchHome, HomeData.
  django-base-url.ts  - djangoBaseUrl(), djangoMediaUrl(), getCsrfToken().
  tailwind-config-NOTE.txt - No tailwind.config; Tailwind v4; globals.css tokens.
  ProductCard.tsx     - Product card. 100% utility-driven, uses .card + .muted.
  globals.css         - :root vars, .card, .muted, .btn-grad, .btn-solid.

Actual source paths:
  storefront/src/components/Navbar.tsx
  storefront/src/components/ProductCard.tsx
  storefront/src/lib/api.ts
  storefront/src/lib/django.ts
  storefront/src/app/globals.css
