# HI Seas Lures — Project Page

*Last updated from repo docs. Sync or copy this content into Wiki.js as needed.*

---

## Overview

**HI Seas Lures** is an e‑commerce stack with **Django** as the source of truth (storefront, API, Stripe) and a **Next.js** backoffice (TypeScript, Tailwind, App Router) for staff. Local docs run on **Wiki.js** (Docker, port 3001).

---

## Tech Stack

| Layer        | Stack |
|-------------|--------|
| Backend     | Django 6, PostgreSQL, Stripe |
| Storefront  | Django templates, cart, checkout |
| Backoffice  | Next.js (TS), Tailwind, staff-only API |
| Docs        | Wiki.js (docker-compose.wikijs.yml) |

---

## Main Features

- **Store:** Products, cart, checkout, Stripe Payment Intents, order status (pending/paid/failed).
- **Backoffice:** Dashboard (KPIs, revenue analytics, monthly target, top categories, traffic, active user, conversion, **Recent Orders**, **Recent Activity**), Orders (list, detail, bulk status, CSV export), Products (list, detail, edit, SKU, thumbnails), Customers, Discounts summary, Inventory (levels, movements, scan, labels PDF).
- **Inventory:** Stock levels and movements, QR scan (MB\|SKU or plain SKU), receipt +1 with idempotency, undo last scan, SKU aliases when product SKU is changed, PDF labels (by product_ids or low stock), order→PAID decrements stock (idempotent per order item).

---

## Docs in This Repo

- **Runbooks:** [Backoffice dev](runbooks/backoffice-dev.md), [Wiki.js](runbooks/wikijs.md)
- **Sprints:** [Sprint 0/1 plan](sprints/sprint-0-1-plan.md), [Inventory Phase 1](sprints/inventory-phase1-plan.md)
- **Process:** [GitHub Projects](project-management/github-projects.md)

---

## Quick Commands

```bash
# Backoffice (Next)
cd backoffice && pnpm install && pnpm dev   # → http://localhost:3000

# Django
poetry install && poetry run python manage.py runserver   # → http://localhost:8000

# Wiki.js
docker compose -f docker-compose.wikijs.yml up -d   # → http://localhost:3001
```

---

## Repository

- **GitHub:** Push to `origin main` (or your configured remote).
- **Wiki.js:** Content can be synced from this repo or copied from `docs/` into Wiki.js pages.
