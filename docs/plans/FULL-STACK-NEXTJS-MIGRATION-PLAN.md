# Full-Stack Next.js Migration Plan

**Branch:** `Full-Stack-Next.js`  
**Status:** In Progress  
**Last Updated:** February 2026

---

## 1. Executive Summary

### Goal
Replace the Django backend entirely with a Cloudflare-native stack. The storefront and backoffice Next.js apps remain as two separate frontends (Option B); both will call a new Hono API deployed on Cloudflare Workers. No Django code will remain after migration.

### Target Stack
| Component | Technology |
|-----------|------------|
| **API** | Hono on Cloudflare Workers |
| **Frontends** | Next.js storefront + Next.js backoffice (Cloudflare Pages) |
| **Database** | Neon PostgreSQL (migrate existing DB to Neon) |
| **ORM** | Drizzle |
| **File Storage** | Cloudflare R2 |
| **Auth** | Auth.js (in Next.js apps); Workers API verifies session/JWT |

### Scope
- **In scope:** Store API, Backoffice API, auth, cart, checkout, Stripe (including webhook), scheduled jobs, file uploads, feature flags.
- **Out of scope:** Features already pinned/deferred (per existing project docs). PIM/ERP sync remains stubbed until addressed later.

### Success Criteria
- Storefront: browse products, account, cart, checkout, payment (Stripe) — parity with current behavior.
- Backoffice: staff login, dashboard, orders, products, inventory, customers, finance, purchases, payroll, documents, staff management, settings — parity with current behavior.
- Stripe webhook: exact parity (signature verification, idempotency, order status updates).
- Tests: included in plan; written after each phase's core implementation.

---

## 2. Current State

### Django Apps
- **config** — settings, URLs, WSGI/ASGI, CORS, auth config.
- **store** — e-commerce models, store API, cart/checkout, Stripe webhook, Django template pages (some legacy).
- **bo** — backoffice models, backoffice API, permissions, audit log.

### Store API Endpoints (mounted at `/api/`)

| Path | Method | Description |
|------|--------|-------------|
| `config/` | GET | Store config (feature flags, currency, etc.) |
| `storefront-copy/` | GET | Key-value copy overrides |
| `home/` | GET | Homepage data (featured, limited drops, etc.) |
| `products/` | GET | Product list (paginated, filters) |
| `products/<slug>/` | GET | Product detail |
| `recommendations/` | GET | Product recommendations |
| `products/<slug>/reviews/` | GET | Product reviews |
| `reviews/create/` | POST | Create review |
| `categories/` | GET | Categories list |
| `categories/<slug>/` | GET | Category detail |
| `tags/` | GET | Product tags (shop filters) |
| `search/` | GET | Search products |
| `search/suggest/` | GET | Search suggestions |
| `limited-drops/` | GET | Limited drop products |
| `builder/results/` | POST | Builder results |
| `auth/me/` | GET | Current user |
| `auth/login/` | POST | Login |
| `auth/logout/` | POST | Logout |
| `auth/signup/` | POST | Signup |
| `auth/password-reset/` | POST | Password reset |
| `profile/` | GET | User profile |
| `profile/update/` | PATCH | Update profile |
| `orders/` | GET | User order history |
| `returns/` | GET | Returns list |
| `returns/create/` | POST | Create return |
| `returns/<id>/` | GET | Return detail |
| `wishlist/` | GET | Wishlist |
| `wishlist/add/<product_id>/` | POST | Add to wishlist |
| `wishlist/remove/<product_id>/` | POST | Remove from wishlist |
| `newsletter/subscribe/` | POST | Newsletter signup |
| `blog/` | GET | Blog list |
| `blog/<slug>/` | GET | Blog detail |
| `subscriptions/` | GET | Subscriptions list |
| `subscriptions/create/` | POST | Create subscription |

### Cart & Checkout (Django views, not in store API)

| Path | Method | Description |
|------|--------|-------------|
| `cart/` | GET | Cart page |
| `cart/add/<product_id>/` | POST | Add to cart |
| `cart/update/<product_id>/` | POST | Update quantity |
| `cart/remove/<product_id>/` | POST | Remove from cart |
| `cart/data/` | GET | Cart data (AJAX) |
| `cart/apply-coupon/` | POST | Apply coupon |
| `cart/remove-coupon/` | POST | Remove coupon |
| `cart/estimate-shipping/` | POST | Estimate shipping |
| `checkout/` | GET | Checkout page |
| `checkout/init-payment/` | POST | Init Stripe PaymentIntent |
| `checkout/update-payment/` | POST | Update PaymentIntent |
| `checkout/validate-address/` | POST | Validate address |
| `checkout/create-order/` | POST | Create order after payment |
| `checkout/success/` | GET | Success page |
| `stripe/webhook/` | POST | Stripe webhook |

### Backoffice API Endpoints (mounted at `/bo/api/`)

| Path | Method | Description |
|------|--------|-------------|
| `` | GET | API root |
| `me/` | GET | Current staff user + permissions |
| `metrics/net-sales/` | GET | Net sales metric |
| `metrics/net-sales-week-compare/` | GET | Net sales week compare |
| `metrics/orders-fulfilled-week-compare/` | GET | Orders fulfilled compare |
| `metrics/visitors-week-compare/` | GET | Visitors week compare |
| `metrics/visitors-range-compare/` | GET | Visitors range compare |
| `metrics/revenue-analytics/` | GET | Revenue analytics |
| `analytics/feed/` | GET | Analytics feed |
| `orders/` | GET | Orders list |
| `orders/<id>/` | GET/PATCH | Order detail |
| `orders/<id>/ubl.xml` | GET | UBL export |
| `orders/<id>/documents/` | GET | Order documents |
| `orders/<id>/documents/upload/` | POST | Upload order document |
| `orders/bulk-status/` | POST | Bulk status update |
| `orders/export.csv` | GET | Orders CSV export |
| `pages/orders/summary/` | GET | Orders summary |
| `products/` | GET | Products list |
| `products/<id>/` | GET/PATCH | Product detail |
| `products/<id>/archive/` | POST | Archive product |
| `products/<id>/unarchive/` | POST | Unarchive product |
| `products/<id>/images/` | POST | Upload product images |
| `products/<id>/images/<image_id>/` | PATCH | Patch product image |
| `products/bulk/` | POST | Bulk product action |
| `products/export.csv` | GET | Products CSV export |
| `pages/products/summary/` | GET | Products summary |
| `customers/` | GET | Customers list |
| `customers/<email_key>/` | GET | Customer detail |
| `pages/customers/summary/` | GET | Customers summary |
| `pages/discounts/summary/` | GET | Discounts summary |
| `pages/finance/summary/` | GET | Finance summary |
| `pages/finance/vat-summary/` | GET | VAT summary |
| `pages/finance/vat-export.csv` | GET | VAT CSV export |
| `pages/finance/ledger-summary/` | GET | Ledger summary |
| `orders/receivables/` | GET | Receivables |
| `purchases/` | GET/POST | Purchases list/create |
| `purchases/<id>/` | GET/PATCH | Purchase detail |
| `purchases/<id>/documents/` | GET | Purchase documents |
| `purchases/<id>/documents/upload/` | POST | Upload purchase document |
| `pages/tax/calendar/` | GET | Tax calendar |
| `payroll/employees/` | GET | Payroll employees |
| `payroll/employees/create/` | POST | Create employee |
| `payroll/payments/` | GET | Payroll payments |
| `payroll/payments/create/` | POST | Create payment |
| `payroll/payments/<id>/documents/` | GET | Payment documents |
| `payroll/payments/<id>/documents/upload/` | POST | Upload payslip |
| `documents/` | GET | Documents list |
| `deductions/time/` | GET | Time entries |
| `deductions/time/export.csv` | GET | Time export |
| `deductions/time/create/` | POST | Create time entry |
| `deductions/time/<id>/` | GET/PATCH | Time entry detail |
| `deductions/mileage/` | GET | Mileage entries |
| `deductions/mileage/export.csv` | GET | Mileage export |
| `deductions/mileage/create/` | POST | Create mileage entry |
| `deductions/mileage/<id>/` | GET/PATCH | Mileage entry detail |
| `bank/transactions/` | GET | Bank transactions |
| `bank/transactions/import/` | POST | Import bank CSV |
| `bank/transactions/<id>/` | GET/PATCH | Bank transaction detail |
| `inventory/lookup/` | GET | Inventory lookup |
| `inventory/movements/` | GET | Inventory movements |
| `inventory/movements/<uuid>/` | GET | Movement detail |
| `inventory/levels/` | GET | Stock levels |
| `inventory/levels/export.csv` | GET | Levels CSV export |
| `inventory/movements/export.csv` | GET | Movements CSV export |
| `inventory/summary/` | GET | Inventory summary |
| `inventory/labels.pdf` | GET | Inventory labels PDF |
| `pages/dashboard/recent-orders/` | GET | Dashboard recent orders |
| `pages/dashboard/recent-activity/` | GET | Dashboard recent activity |
| `audit-log/` | GET | Audit log |
| `regions/` | GET | Regions list |
| `settings/company/` | GET/PATCH | Company settings |
| `storefront-copy/` | GET/PATCH | Storefront copy |
| `staff/` | GET | Staff list |
| `staff/invite/` | POST | Invite staff |
| `staff/<id>/` | PATCH | Update staff |
| `staff/change-password/` | POST | Change own password |
| `tags/` | GET/POST | Product tags |
| `tags/<id>/` | GET/PATCH | Tag detail |

### Auth (Current)
- Django auth + django-allauth (email, optional Google).
- Session cookies + CSRF for cross-origin Next.js requests.
- CustomAccountAdapter for redirects (backoffice vs storefront).
- Staff permissions: view_* / manage_* per area (BackofficePermission model).

### Key Models (Store)
- Profile, CurrencyExchangeRate, CustomerGroup, TieredPrice, ProductTag, Product, ProductSkuAlias, ProductImage, ProductVariant
- StockLevel, StockMovement, PromoCode, Order, OrderItem, Subscription
- Return, ReturnItem, Wishlist, BlogPost, NewsletterSubscriber, Visitorday, Category

### Key Models (BO)
- AuditLog, StaffRequirePasswordChange, CompanySettings
- Document (GenericForeignKey to Order/Purchase/PayrollPayment)
- Purchase, TaxDeadline, PayrollEmployee, PayrollPayment
- TimeEntry, MileageEntry, BankTransaction, StorefrontCopy

### Background Jobs
- `sync_pim_erp` — PIM/ERP sync (stub)
- `sync_marketplaces` — Marketplace sync (stub)
- `send_low_stock_alerts` — Email low-stock alerts

---

## 3. Target Architecture

### High-Level
```
┌─────────────────────┐     ┌─────────────────────┐
│  Storefront (Next)  │     │  Backoffice (Next)  │
│  Cloudflare Pages   │     │  Cloudflare Pages   │
└─────────┬───────────┘     └─────────┬───────────┘
          │                           │
          │    HTTPS                  │    HTTPS
          ▼                           ▼
┌─────────────────────────────────────────────────┐
│           Hono API (Cloudflare Workers)          │
│  /api/* (store)  |  /bo/api/* (backoffice)       │
└─────────┬───────────────────────────────────────┘
          │
          ├──────────────────┬─────────────────────┐
          ▼                  ▼                     ▼
   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
   │ Neon Postgres│   │  R2 Storage  │   │  Auth (JWT)  │
   │   (Drizzle)  │   │ (images/docs)│   │  KV / verify │
   └──────────────┘   └──────────────┘   └──────────────┘
```

### API Route Structure (Hono)
- Base: `https://api.yourdomain.com` (or subdomain)
- Store: `/api/*` (mirrors current store API paths)
- Backoffice: `/bo/api/*` (mirrors current BO API paths)
- Cart/checkout: `/cart/*`, `/checkout/*`, `/stripe/webhook` (new API routes)

### Database
- Migrate existing PostgreSQL to Neon (pg_dump → Neon import, or Neon migration tools).
- Drizzle schema: recreate from Django migrations (45+ migrations). Use `drizzle-kit` for migrations.
- Document model: implement polymorphic relation (content_type + object_id) or separate tables per entity (order_documents, purchase_documents, payroll_documents). Recommend separate tables for clarity on Workers.

### File Storage
- Product images: R2 bucket `products/`
- Document uploads: R2 bucket `documents/` with path `{kind}/{object_id}_{uuid}_{filename}`

### Auth Flow
- Auth.js in Next.js apps: credentials + optional Google. Session stored (cookie or JWT).
- API calls to Workers: send session token (JWT or signed cookie). Workers verify via shared secret or JWKS.
- Staff vs customer: JWT claims or session metadata. BO routes enforce staff + permission checks.

---

## 4. Schema Migration

### Approach
1. Export current schema from Django DB (pg_dump --schema-only or introspect).
2. Create Drizzle schema files matching tables, columns, indexes, constraints.
3. Use Neon's migration or `drizzle-kit push` for initial sync if starting fresh on Neon; otherwise ensure Drizzle schema matches migrated DB.

### Naming
- Keep snake_case in DB (Django convention) for minimal migration pain. Drizzle can map to camelCase in TS if desired.

### Document / Polymorphic
- Option A: Keep content_type + object_id (Django style). Drizzle supports it via custom relations.
- Option B: Separate tables: `order_documents`, `purchase_documents`, `payroll_documents`. Simpler queries, clearer. **Recommend Option B.**

---

## 5. Auth Migration

### User Model
- Reuse Django auth_user table or migrate to new `users` table. If reusing, ensure password hashes are compatible (Django uses PBKDF2; Auth.js can verify or we migrate to bcrypt on first login).

### Staff Permissions
- Map BackofficePermission codenames to role/claim in JWT or session. Enforce in Hono middleware per route group.

### Session / JWT
- Auth.js issues JWT or session cookie. Workers API validates on each request. Use `hono-auth` or custom middleware.

---

## 6. Store API Migration

### Endpoint Mapping
- Each Django `api_views.*` function → Hono route handler. Preserve request/response shapes for frontend compatibility.

### Business Logic
- Pricing: tiered (TieredPrice), B2B (CustomerGroup), multi-currency (CurrencyExchangeRate). Reimplement in TS.
- Stock: StockLevel.available_quantity, reserved_quantity. Reimplement reservation logic.
- Reviews: aggregate, create. Same logic.
- Search: reimplement (LIKE/ILIKE or full-text; consider future Algolia/Meilisearch if needed).

### Contract Testing
- After each endpoint: compare response shape to Django API. Use snapshot or schema tests.

---

## 7. Backoffice API Migration

### Endpoint Mapping
- Each BO view → Hono route. Group by domain (orders, products, customers, etc.).

### Permissions
- Middleware: load user, check permission for route. Return 403 if missing.

### Heavy Endpoints
- Revenue analytics, finance VAT, ledger: complex aggregations. Port Django ORM queries to Drizzle SQL.
- CSV/PDF/UBL: generate in Workers. Use libraries compatible with Workers (no Node fs; use streams/buffers).

### Document Upload
- Multipart form → R2. Create Document record (or order_document, etc.) with R2 key.

---

## 8. Cart and Checkout

### Cart Storage
- Option A: Session (encrypted cookie) — stateless, works with Workers.
- Option B: DB-backed cart (cart table, user_id or session_id). More durable.
- **Recommend Option A** for MVP; migrate to B if needed (e.g. cross-device).

### Checkout Flow
1. `init-payment`: create Stripe PaymentIntent, return client_secret.
2. `update-payment`: update amount if cart changes.
3. `validate-address`: validate shipping (optional external API or basic validation).
4. `create-order`: after Stripe confirms, create Order + OrderItems, decrement stock, clear cart.
5. Webhook: Stripe sends `payment_intent.succeeded` → update Order status, etc. Verify signature, idempotent.

### Stripe Webhook
- Exact parity: same events, same handling. Verify `Stripe-Signature`, parse body, handle `payment_intent.succeeded`, `payment_intent.payment_failed`, etc.

---

## 9. File and Media

### Product Images
- Upload from BO → R2. Store key in product_images table. Serve via R2 public URL or Workers proxy.

### Document Uploads
- Upload from BO (orders, purchases, payroll) → R2. Store in documents table (or order_documents, etc.) with R2 key.

---

## 10. Scheduled Jobs

### Cloudflare Cron
- Workers support cron triggers. Create scheduled Worker for:
  - `send_low_stock_alerts` (daily or configurable)
  - `sync_pim_erp`, `sync_marketplaces` (stubs; run no-op or log)

### Implementation
- Single Worker with route `/internal/cron/low-stock` (or similar). Protect with secret header. Call same business logic as Django command.

---

## 11. Frontend Changes

### Storefront
- Change `NEXT_PUBLIC_DJANGO_BASE_URL` → `NEXT_PUBLIC_API_URL` (Workers API base).
- Remove Django CSRF for API calls (Workers uses JWT/session).
- Auth: switch to Auth.js. Update login/signup/profile flows.

### Backoffice
- Same: point to Workers API. Auth via Auth.js. Remove `django.ts` helpers; replace with `api.ts` pointing to Workers.

---

## 12. Environment and Deployment

### Env Vars (Workers)
- `DATABASE_URL` (Neon connection string)
- `R2_BUCKET` (binding)
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- `AUTH_SECRET` (JWT signing)
- `CORS_ORIGINS` (storefront + backoffice origins)
- Feature flags (optional: from DB or env)

### Deployment
- Workers: `wrangler deploy`
- Pages: Connect repo, build storefront + backoffice
- Neon: Create project, migrate data, set DATABASE_URL

---

## 13. Risks and Mitigations

| Risk | Mitigation |
|------|-------------|
| Auth/permission bugs | Thorough testing of BO routes; permission matrix doc |
| Stripe/webhook bugs | Idempotency, signature verification, parity tests |
| Data integrity | Schema diff before migration; transactional order creation |
| Workers cold start / timeout | Optimize queries; Neon serverless driver is fast |
| R2 upload size limits | Check Workers limits; chunk if needed |

---

## 14. References

- ADR 0001: Mixed architecture (Django + Next)
- Django models: `store/models.py`, `bo/models.py`
- Django API views: `store/api_views.py`, `bo/views.py`, `bo/views_products.py`, `bo/views_staff.py`, `bo/views_tags.py`, `bo/views_p3.py`
- Store URLs: `store/urls.py`, `store/api_urls.py`
- Config: `config/settings.py`, `config/urls.py`
