# Full-Stack Next.js Migration Roadmap

**Branch:** `Full-Stack-Next.js`  
**Plan:** [FULL-STACK-NEXTJS-MIGRATION-PLAN.md](./FULL-STACK-NEXTJS-MIGRATION-PLAN.md)

---

## Overview

| Phase | Focus | Est. Duration |
|-------|-------|---------------|
| Phase 1 | Foundation (API project, Drizzle, Neon, Auth) | 1–2 weeks |
| Phase 2 | Store API + Cart + Checkout + Stripe | 2–3 weeks |
| Phase 3 | Backoffice API (by area) | 3–5 weeks |
| Phase 4 | Jobs, Files, Frontend Wiring | 1–2 weeks |
| Phase 5 | Testing, Cutover, Cleanup | 1–2 weeks |

**Total estimate:** ~8–14 weeks (one developer, full-time)

---

## Phase 1: Foundation

**Goal:** API project runs on Workers, connects to Neon, Auth.js works, storefront can log in and fetch products from new API.

### 1.1 Project Setup
- [x] Create `api/` directory (or `packages/api`) for Hono + Workers project
- [x] Initialize with `npm create cloudflare@latest` or `wrangler init`
- [x] Configure `wrangler.toml` for Workers, bindings (R2, env)
- [x] Add Hono, Drizzle, Neon serverless driver
- [x] Set up TypeScript, ESLint

### 1.2 Database
- [x] Create Neon project (or migrate existing Postgres to Neon)
- [x] Install Drizzle, `@neondatabase/serverless`
- [x] Create Drizzle schema from Django models (store + bo)
- [x] Run `drizzle-kit push` or migrations to sync schema
- [x] Verify connection from Workers (local `wrangler dev`)
- [ ] Document model: separate tables (order_documents, purchase_documents, payroll_documents) — Phase 3.8

### 1.3 Auth
- [x] Add Auth.js to storefront (credentials provider)
- [x] Configure JWT strategy; API token in session for authenticated calls
- [x] Hono auth: verify JWT on GET /api/auth/me
- [x] Implement `/api/auth/me`, `/api/auth/login`, `/api/auth/signup`, `/api/auth/logout`
- [x] Implement `/bo/api/me` (Phase 3)
- [ ] Configure optional Google OAuth — Phase 2

### 1.4 First Store Endpoints
- [x] `GET /api/config` — feature flags, currency (from env or DB)
- [x] `GET /api/products` — list products (paginated)
- [x] `GET /api/products/:slug` — product detail
- [x] `GET /api/categories` — categories
- [x] `GET /api/tags` — tags

### 1.5 Frontend Wiring
- [x] Add `NEXT_PUBLIC_API_URL` to storefront and backoffice env
- [x] Update storefront `api.ts` to call Workers API instead of Django
- [x] Test: storefront homepage loads products from new API
- [x] Test: login flow works (Auth.js → API /me)

### 1.6 Tests (Phase 1)
- [x] Contract test: `/api/products` response shape matches expected
- [x] Contract test: `/api/products/:slug` response shape (404 for nonexistent)
- [x] Auth test: `/api/profile` returns 401 when unauthenticated

### Phase 1 Deliverable
Storefront can browse products and log in; data comes from Workers API + Neon. No Django dependency for these flows.

---

## Phase 2: Store API + Cart + Checkout + Stripe

**Goal:** Full store API, cart, checkout, Stripe PaymentIntent, webhook. Customer can complete purchase end-to-end.

### 2.1 Remaining Store API Endpoints
- [x] `GET /api/home`
- [x] `GET /api/storefront-copy`
- [x] `GET /api/recommendations`
- [x] `GET /api/products/:slug/reviews`, `POST /api/reviews/create`
- [x] `GET /api/categories/:slug`
- [x] `GET /api/search`, `GET /api/search/suggest`
- [x] `GET /api/limited-drops`
- [x] `POST /api/builder/results`
- [x] `GET/POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/signup`, `POST /api/auth/password-reset`
- [x] `GET /api/profile`, `PATCH /api/profile/update`
- [x] `GET /api/orders`
- [x] `GET /api/returns`, `POST /api/returns/create`, `GET /api/returns/:id`
- [x] `GET /api/wishlist`, `POST /api/wishlist/add/:id`, `POST /api/wishlist/remove/:id`
- [x] `POST /api/newsletter/subscribe`
- [x] `GET /api/blog`, `GET /api/blog/:slug`
- [x] `GET /api/subscriptions`, `POST /api/subscriptions/create`

### 2.2 Cart API
- [x] `GET /cart/data` — return cart (from session or DB)
- [x] `POST /cart/add/:product_id`
- [x] `POST /cart/update/:product_id`
- [x] `POST /cart/remove/:product_id`
- [x] `POST /cart/apply-coupon`
- [x] `POST /cart/remove-coupon`
- [x] `POST /cart/estimate-shipping`

### 2.3 Checkout API
- [x] `POST /checkout/init-payment` — create Stripe PaymentIntent
- [x] `POST /checkout/update-payment` — update amount
- [x] `POST /checkout/validate-address`
- [x] `POST /checkout/create-order` — after payment success, create Order, OrderItems, update stock

### 2.4 Stripe Webhook
- [x] `POST /stripe/webhook` — verify signature, handle `payment_intent.succeeded`, `payment_intent.payment_failed`
- [x] Idempotency: check if order already created for payment_intent_id
- [x] Update Order status (pending → paid, pending → failed)
- [ ] Send order confirmation email — pinned for later

### 2.5 Frontend
- [x] Storefront: wire cart, checkout to new API
- [x] Storefront: Stripe Elements using client_secret from init-payment
- [x] Storefront: success page after checkout

### 2.6 Optional Auth (Phase 2)
- [ ] Configure optional Google OAuth

### 2.7 Tests (Phase 2)
- [ ] Checkout flow E2E or integration test
- [ ] Webhook: mock Stripe event, verify order created (requires Stripe CLI or full integration)
- [x] Webhook: verify signature rejection for invalid payload

### Phase 2 Deliverable
Customer can add to cart, apply coupon, complete checkout with Stripe, and receive order confirmation. Webhook updates order status correctly.

---

## Phase 3: Backoffice API

**Goal:** Full backoffice API parity. Staff can manage orders, products, inventory, customers, finance, etc.

### 3.1 Auth & Permissions *(partial)*
- [x] `GET /bo/api/me` — verify JWT, require staff, return user + permissions
- [x] Backoffice Auth.js + JWT (when NEXT_PUBLIC_API_URL set)
- [x] BO middleware: require staff, load permissions from Django auth tables
- [x] Permission checks per route (view_orders, view_products, view_customers; superusers bypass)

### 3.2 Orders
- [x] `GET /bo/api/orders`, `GET /bo/api/orders/:id`, `PATCH /bo/api/orders/:id`
- [x] `GET /bo/api/orders/:id/ubl.xml`
- [x] `GET /bo/api/orders/:id/documents`, `POST /bo/api/orders/:id/documents/upload`
- [x] `POST /bo/api/orders/bulk-status`
- [x] `GET /bo/api/orders/export.csv`
- [x] `GET /bo/api/pages/orders/summary`
- [x] `GET /bo/api/orders/receivables`

### 3.3 Products *(partial)*
- [x] `GET /bo/api/products`, `GET /bo/api/products/:id`
- [x] `PATCH /bo/api/products/:id`
- [x] `POST /bo/api/products/:id/archive`, `POST /bo/api/products/:id/unarchive`
- [x] `POST /bo/api/products/:id/images`, `PATCH/DELETE /bo/api/products/:id/images/:imageId`, `GET .../file` *(requires R2)*
- [x] `POST /bo/api/products/bulk`
- [x] `GET /bo/api/products/export.csv`
- [x] `GET /bo/api/pages/products/summary`

### 3.4 Customers
- [x] `GET /bo/api/customers`, `GET /bo/api/customers/:email_key`
- [x] `GET /bo/api/pages/customers/summary`

### 3.5 Metrics & Dashboard
- [x] `GET /bo/api/metrics/net-sales`, `net-sales-week-compare`
- [x] `GET /bo/api/metrics/orders-fulfilled-week-compare`
- [x] `GET /bo/api/metrics/visitors-week-compare`, `visitors-range-compare`
- [x] `GET /bo/api/metrics/revenue-analytics`
- [x] `GET /bo/api/analytics/feed`
- [x] `GET /bo/api/pages/dashboard/recent-orders`, `recent-activity`

### 3.6 Discounts & Finance *(partial)*
- [x] `GET /bo/api/pages/discounts/summary`
- [x] `GET /bo/api/pages/finance/summary`
- [x] `GET /bo/api/pages/finance/vat-summary`, `vat-export.csv`
- [x] `GET /bo/api/pages/finance/ledger-summary`

### 3.7 Inventory
- [x] `GET /bo/api/inventory/lookup`
- [x] `GET /bo/api/inventory/movements`, `POST /bo/api/inventory/movements`, `GET /bo/api/inventory/movements/:uuid`
- [x] `GET /bo/api/inventory/levels`
- [x] `GET /bo/api/inventory/levels/export.csv`, `movements/export.csv`
- [x] `GET /bo/api/inventory/summary`
- [ ] `GET /bo/api/inventory/labels.pdf` *(returns 501; requires PDF lib)*

### 3.8 Purchases & Payroll
- [x] `GET/POST /bo/api/purchases`, `GET/PATCH /bo/api/purchases/:id`
- [x] `GET /bo/api/purchases/:id/documents`, `POST .../documents/upload`, `GET .../documents/:docId/file`
- [x] `GET /bo/api/pages/tax/calendar`
- [x] `GET /bo/api/payroll/employees`, `POST .../employees/create`
- [x] `GET /bo/api/payroll/payments`, `POST .../payments/create`
- [x] `GET /bo/api/payroll/payments/:id/documents`, `POST .../documents/upload`, `GET .../documents/:docId/file`
- [x] `GET /bo/api/documents`

### 3.9 Deductions & Bank (P3)
- [x] `GET /bo/api/deductions/time`, `POST .../create`, `GET/PATCH/DELETE .../:entry_id`
- [x] `GET /bo/api/deductions/time/export.csv`
- [x] `GET /bo/api/deductions/mileage`, `POST .../create`, `GET/PATCH/DELETE .../:entry_id`
- [x] `GET /bo/api/deductions/mileage/export.csv`
- [x] `GET /bo/api/bank/transactions`, `POST .../import`, `GET/PATCH .../:transaction_id`

### 3.10 Settings, Staff, Tags
- [x] `GET /bo/api/regions`
- [x] `GET/PATCH /bo/api/settings/company`
- [x] `GET/PATCH /bo/api/storefront-copy`
- [x] `GET /bo/api/staff` *(invite/update/change-password return 501; require Django auth)*
- [x] `POST /bo/api/staff/invite`, `PATCH /bo/api/staff/:id`, `POST /bo/api/staff/change-password`
- [x] `GET/POST /bo/api/tags`, `GET/PATCH/DELETE /bo/api/tags/:id`
- [x] `GET /bo/api/audit-log`

### 3.11 R2 Document Upload
- [x] Configure R2 bucket binding (wrangler.toml)
- [x] Implement document upload to R2, store key in DB *(orders, purchases, payroll, product images)*
- [x] Serve document URLs (Workers proxy via /.../file endpoints)

### 3.12 Tests (Phase 3)
- [ ] Permission tests: unauthenticated / wrong permission returns 403
- [ ] Key BO flows: create product, update order, upload document

### Phase 3 Deliverable
Backoffice fully functional against Workers API. All BO pages work as before.

---

## Phase 4: Jobs, Files, Frontend Wiring

**Goal:** Scheduled jobs run, file storage works, frontends fully wired, feature flags.

### 4.1 Scheduled Jobs
- [x] Create cron Worker for `send_low_stock_alerts`
- [x] Implement low-stock logic (query StockLevel, email via Resend if below reorder_point)
- [x] Stub `sync_pim_erp`, `sync_marketplaces` (GET /internal/cron/sync-pim-erp, sync-marketplaces)
- [x] Configure `wrangler.toml` cron triggers (daily 9am UTC)

### 4.2 File Storage
- [x] Product images: upload from BO → R2, store key
- [x] Serve product images via Workers proxy (GET .../file)
- [x] Document uploads: order, purchase, payroll all use R2 when configured

### 4.3 Frontend Wiring
- [x] Backoffice: remove all Django references (`django.ts`, `NEXT_PUBLIC_DJANGO_BASE_URL`)
- [x] Backoffice: point all fetches to Workers API
- [x] Storefront: same (django.ts removed, urls.ts)
- [ ] Feature flags: load from API config or env

### 4.4 Environment Parity
- [x] Document all env vars (api/ENV.md, .dev.vars.example)
- [x] `.env.example` for storefront/, backoffice/

### Phase 4 Deliverable
Jobs run on schedule, files in R2, frontends use only Workers API. No Django calls.

---

## Phase 5: Testing, Cutover, Cleanup

**Goal:** Production cutover, Django deprecated, docs updated.

### 5.1 Testing
- [ ] Run full regression: storefront flows (browse, cart, checkout)
- [ ] Run full regression: backoffice flows (orders, products, inventory, finance)
- [ ] Stripe webhook in production (test mode)
- [ ] Load test (optional): verify Workers handle expected traffic

### 5.2 Cutover
- [ ] Deploy Workers to production (api.yourdomain.com or similar)
- [ ] Deploy storefront + backoffice to Cloudflare Pages
- [ ] Update DNS / env to point to new API
- [ ] Monitor for errors, rollback plan if needed

### 5.3 Cleanup
- [x] Remove Django code (store, bo, config, manage.py, etc.)
- [x] Remove Python deps (pyproject.toml, poetry, requirements.txt)
- [x] Update start_project.ps1 for Workers API (PostgreSQL, Drizzle, wrangler dev)
- [ ] Update README, runbooks
- [ ] Update ADR 0001 or add new ADR for full-stack Next.js

### Phase 5 Deliverable
Production runs on Cloudflare. Django is gone. Migration complete.

---

## Dependency Graph

```
Phase 1 (Foundation)
    └── Phase 2 (Store + Checkout)
            └── Phase 3 (Backoffice)
                    └── Phase 4 (Jobs, Files)
                            └── Phase 5 (Cutover)
```

Phase 2 depends on Phase 1 (auth, DB). Phase 3 depends on Phase 2 (order creation for BO). Phase 4 can partially overlap with Phase 3. Phase 5 is final.

---

## Master Checklist (Summary)

Use this for tracking. Each item maps to a task above.

- [x] **P1.1** Project setup (api/, wrangler, Hono, Drizzle)
- [x] **P1.2** Database (Neon, Drizzle schema, migrate)
- [x] **P1.3** Auth (Auth.js, JWT, middleware)
- [x] **P1.4** First store endpoints (config, products, categories, tags)
- [x] **P1.5** Frontend wiring (NEXT_PUBLIC_API_URL)
- [x] **P1.6** Phase 1 tests
- [x] **P2.1** Remaining store API
- [x] **P2.2** Cart API
- [x] **P2.3** Checkout API
- [x] **P2.4** Stripe webhook
- [x] **P2.5** Storefront cart/checkout
- [ ] **P2.6** Phase 2 tests (2.7) — partial: webhook signature rejection done
- [x] **P3.1** BO auth & permissions
- [x] **P3.2** BO Orders
- [x] **P3.3** BO Products (incl. images)
- [x] **P3.4** BO Customers
- [x] **P3.5** BO Metrics & Dashboard
- [x] **P3.6** BO Discounts & Finance
- [x] **P3.7** BO Inventory — partial: labels.pdf returns 501
- [x] **P3.8** BO Purchases & Payroll
- [x] **P3.9** BO Deductions & Bank
- [x] **P3.10** BO Settings, Staff, Tags
- [x] **P3.11** R2 document upload
- [ ] **P3.12** Phase 3 tests
- [x] **P4.1** Scheduled jobs (low stock alerts)
- [x] **P4.2** File storage (R2)
- [x] **P4.3** Frontend wiring complete (backoffice)
- [x] **P4.4** Env parity
- [ ] **P5.1** Full regression tests
- [ ] **P5.2** Cutover
- [x] **P5.3** Cleanup (remove Django)
