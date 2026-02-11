# Back Office Dashboard Roadmap

This is a living roadmap for the Next.js Back Office. Update it as new tasks are added.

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
| KpiNetSales | `getNetSalesWeekCompare()` | Real data |
| KpiFulfilledOrdersThisWeek | `getFulfilledOrdersWeekCompare()` | Real data |
| KpiVisitorsThisWeek | `getVisitorsWeekCompare()` | Real data |
| KpiRevenueAnalytics | `getRevenueAnalytics(range)` | Real data |
| KpiAov | `getOrdersSummary()` | Real data |
| KpiTopProducts | `getProductsSummary()` | Real data |
| KpiUniqueCustomers | `getCustomersSummary()` | Real data |
| KpiDiscounts | `getDiscountsSummary()` | Real data |
| KpiTopShippingCountries | `getOrdersSummary()` | Real data |
| DashboardRecentSection | `getDashboardRecentOrders()`, `getDashboardRecentActivity()` | Real data |

**Shared infrastructure:**
- `DashboardRangeProvider` / `useDashboardRange()` — shared date range (7d, 30d, 90d)
- `useBoFetch` — shared fetch hook for loading, error, retry (`backoffice/src/lib/useBoFetch.ts`)
- `KpiCardSkeleton` — loading skeleton for KPI cards
- `PageHeader` + `DashboardRangeSelector` — dashboard header with range dropdown

---

## 3. Prioritized Roadmap

### Phase A: Dashboard Enhancements

- ~~**A1. Replace placeholder cards with real data**~~ **Done** — KpiAov, KpiTopProducts, KpiUniqueCustomers, KpiDiscounts, KpiTopShippingCountries
- ~~**A2. Add date range selector**~~ **Done** — `DashboardRangeProvider`, `DashboardRangeSelector`
- ~~**A3. Improve loading and error states**~~ **Done** — `KpiCardSkeleton`, retry buttons on all KPIs
- ~~**A4. Mobile layout**~~ **Done** — Grid stacks on mobile, `min-w-0`, `overflow-x-auto` for tables

### Phase B: Page-by-Page Improvements

- **B1. Orders page** — Filter presets, export UX, bulk actions feedback, order detail drawer polish.
- **B2. Products page** — CRUD panel UX, image management, inline editing, archive/restore flows.
- **B3. Customers page** — Summary KPIs, customer detail drawer, search/filter.
- **B4. Discounts page** — Wire to `getDiscountsSummary`, charts, filters.
- **B5. Inventory pages** — Scan UX, movements table, low-stock alerts on dashboard.
- **B6. Settings page** — Define scope (config, preferences, integrations) and implement.

### Phase C: Shared Infrastructure

- ~~**C1. Data fetching patterns**~~ **Done** — `useBoFetch` hook; KpiAov uses it; others can migrate.
- **C2. Shared UI components** — KPI card skeleton (done), empty states, chart primitives.
- **C3. Currency and formatting** — Centralize `formatCents`, FX handling, locale-aware formatting.

### Phase D: Quality and Maintenance

- **D1. Error boundaries** — Per-section or per-page boundaries.
- **D2. E2E tests** — Smoke tests for login, dashboard load, key page navigation.
- **D3. Accessibility** — ARIA labels, keyboard nav, color contrast.
- ~~**D4. Documentation**~~ **Done** — This file; keep in sync with `.cursor/plans/` roadmap.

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
| Shell, Sidebar | `backoffice/src/components/bo/Shell.tsx`, `Sidebar.tsx` |
| Routes config | `backoffice/src/lib/routes.ts` |
| Runbook | `docs/runbooks/backoffice-dev.md` |

---

## 5. How to Add New Tasks

1. Add a new Phase (e.g., Phase E) or a new item under an existing phase.
2. Use the format: **Phase X. Task ID** — Short description.
3. Note which files/components are affected and any new APIs required.
4. Mark completed items with ~~strikethrough~~ and **Done**.
