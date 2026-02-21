# Back Office Dashboard Roadmap

This is a living roadmap for the Next.js Back Office. Update it as new tasks are added.  
**Plan entry point:** [Back Office Evolution plan](../../plans/backoffice-evolution-plan.md) — status overview, key docs, where to add Phase E.

---

## 1. Current Architecture

- **Stack:** Next.js 16, React 19, Tailwind CSS, TypeScript  
- **Auth:** Cookie-based, Django `/bo/api/me/`  
- **Data:** Fetch from Django `NEXT_PUBLIC_DJANGO_BASE_URL/bo/api/*`

```
Back Office (Next.js)          Django Backend
├── Shell (Sidebar + Topbar)   /bo/api/*
├── MeGate (Auth gate)
├── Dashboard
├── Orders
├── Products
├── Inventory
├── Customers
├── Discounts
└── Settings
```

---

## 2. Current Dashboard State (Updated)

| Component | Data Source | Status |
|-----------|-------------|--------|
| KpiNetSales | `getOrdersSummary({ range, compare, status: "paid" })` | Range-aware, compare/delta |
| KpiFulfilledOrdersThisWeek (Orders Paid) | `getOrdersSummary({ range, compare, status: "paid" })` | Range-aware, compare/delta |
| KpiVisitorsThisWeek | `getVisitorsRangeCompare({ range, compare })` | Range-aware, compare/delta |
| KpiRevenueAnalytics | `getRevenueAnalytics(range)` | Real data |
| KpiAov | `getOrdersSummary({ range, compare, status: "paid" })` | Range-aware, compare/delta |
| KpiTopProducts | `getProductsSummary()` | Real data |
| KpiUniqueCustomers | `getCustomersSummary()` | Real data |
| KpiDiscounts | `getDiscountsSummary()` | Real data |
| KpiTopShippingCountries | `getOrdersSummary()` | Real data |
| DashboardRecentSection | `getDashboardRecentOrders()`, `getDashboardRecentActivity()` | Real data |

**Shared infrastructure:**
- `DashboardRangeProvider` / `useDashboardRange()` — shared date range (7d, 30d, 90d)
- `useBoFetch` — shared fetch hook for loading, error, retry (`backoffice/src/lib/useBoFetch.ts`)
- `KpiCardSkeleton` — loading skeleton for KPI cards
- `SummaryKpiCard` — shared presentational KPI card (title, subtitle, value, delta, headerAction) used by Net Sales, Orders Paid, Visitors, AOV
- `PageHeader` + `DashboardRangeSelector` — dashboard header with range dropdown

---

## 3. Prioritized Roadmap

### Phase A: Dashboard Enhancements

- ~~**A1. Replace placeholder cards with real data**~~ **Done** — KpiAov, KpiTopProducts, KpiUniqueCustomers, KpiDiscounts, KpiTopShippingCountries
- ~~**A2. Add date range selector**~~ **Done** — `DashboardRangeProvider`, `DashboardRangeSelector`
- ~~**A3. Improve loading and error states**~~ **Done** — `KpiCardSkeleton`, retry buttons on all KPIs
- ~~**A4. Mobile layout**~~ **Done** — Grid stacks on mobile, `min-w-0`, `overflow-x-auto` for tables
- ~~**A5. Dashboard Rebuild Phase 1 (range-aware KPIs)**~~ **Done** — Net Sales, Orders Paid, Visitors, AOV use range (7d/30d/90d) and compare/delta; shared `SummaryKpiCard`; backend `visitors_range_compare` and `orders_summary` 90d. See [plans/dashboard-rebuild-phase1-checklist.md](../../plans/dashboard-rebuild-phase1-checklist.md).

### Phase B: Page-by-Page Improvements

- ~~**B1. Orders page**~~ **Done** — Filter presets, export UX (loading + success message), bulk actions feedback, order detail drawer.
- ~~**B2. Products page**~~ **Done** — CRUD panel (`ProductCrudPanel`), image upload/patch/delete, archive/restore, bulk publish/unpublish; empty state uses `EmptyState`.
- ~~**B3. Customers page**~~ **Done** — Summary KPIs (unique, new, returning, repeat rate, avg orders), customer detail drawer, search/filter; empty state uses `EmptyState`.
- ~~**B4. Discounts page**~~ **Done** — Wired to `getDiscountsSummary`, charts (polyline from `chart-utils`), range selector (7d/14d/30d/90d).
- ~~**B5. Inventory pages**~~ **Done** — Scan page, movements table, low-stock card on dashboard (`KpiLowStock` → /inventory).
- ~~**B6. Settings page**~~ **Done** — Scope: Staff Management (superuser), Activity Log, Product Tags; implemented as links to sub-pages.

### Phase C: Shared Infrastructure

- ~~**C1. Data fetching patterns**~~ **Done** — `useBoFetch` hook; KpiAov uses it; others can migrate.
- ~~**C2. Shared UI components**~~ **Done** — KPI card skeleton, `EmptyState` component, `polyline` in `lib/chart-utils.ts` (used by Orders, Products, Discounts, KpiRevenueAnalytics).
- ~~**C3. Currency and formatting**~~ **Done** — `formatCents` from `@/lib/format` used across backoffice; local duplicates removed.

### Phase D: Quality and Maintenance

- ~~**D1. Error boundaries**~~ **Done** — Layout + Shell: `ErrorBoundary` at root, `RouterErrorBoundary` for Sidebar, Topbar, and Main content.
- ~~**D2. E2E tests**~~ **Done** — Playwright: `playwright.config.ts`, `e2e/smoke.spec.ts`; run `pnpm add -D @playwright/test` then `pnpm test:e2e` in backoffice.
- ~~**D3. Accessibility**~~ **Done** — ARIA labels on icon-only or key actions (Topbar, OrderDetailDrawer, KpiNetSales currency, Dashboard range, Orders Export/Refresh, KpiLowStock link); EmptyState has role="status" and aria-label.
- ~~**D4. Documentation**~~ **Done** — This file; keep in sync with `plans/` roadmap.

---

## 4. File Reference

| Purpose | Path |
|---------|------|
| Dashboard page | `backoffice/src/app/(bo)/dashboard/page.tsx` |
| Layout (Shell, MeGate) | `backoffice/src/app/(bo)/layout.tsx` |
| Metrics / API clients | `backoffice/src/lib/metrics.ts` |
| useBoFetch hook | `backoffice/src/lib/useBoFetch.ts` |
| Dashboard range context | `backoffice/src/components/bo/DashboardRangeContext.tsx` |
| Dashboard range selector | `backoffice/src/components/bo/DashboardRangeSelector.tsx` |
| KPI card skeleton | `backoffice/src/components/ui/KpiCardSkeleton.tsx` |
| Empty state | `backoffice/src/components/ui/EmptyState.tsx` |
| Chart utils (polyline) | `backoffice/src/lib/chart-utils.ts` |
| Summary KPI card | `backoffice/src/components/bo/SummaryKpiCard.tsx` |
| KPI Low stock (dashboard) | `backoffice/src/components/bo/KpiLowStock.tsx` |
| Shell, Sidebar | `backoffice/src/components/bo/Shell.tsx`, `Sidebar.tsx` |
| Routes config | `backoffice/src/lib/routes.ts` |
| Runbook | `docs/runbooks/backoffice-dev.md` |
| E2E tests | `backoffice/playwright.config.ts`, `backoffice/e2e/smoke.spec.ts` — run `pnpm add -D @playwright/test` then `pnpm test:e2e` |

---

## 5. How to Add New Tasks

1. Add a new Phase (e.g., Phase E) or a new item under an existing phase.
2. Use the format: **Phase X. Task ID** — Short description.
3. Note which files/components are affected and any new APIs required.
4. Mark completed items with ~~strikethrough~~ and **Done**.
