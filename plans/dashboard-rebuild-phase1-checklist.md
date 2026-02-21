# Phase 1 — Dashboard Rebuild: Implementation Checklist

Part of the **Back-Office Evolution Plan**. This checklist is for implementing the Dashboard Rebuild (range-aware KPIs, compare/delta, shared presentation components).

---

## Decisions (locked in)

1. **Orders card:** Use **orders paid** from `orders_summary` (range-aware; aligned with Orders page).
2. **Visitors:** Make **range-aware** (backend accepts `range`; frontend uses Dashboard range).
3. **Shared components:** **Hybrid** — shared KPI card presentation; each page keeps its own data fetching.

---

## Sub-step 1: Make top 3 KPIs range-aware

### Backend

- [x] **1.1** Extend **visitors** metric for range and compare:
  - In `bo/views.py`, add a new view (e.g. `visitors_range_compare`) or extend `visitors_week_compare` to accept query params: `range` (e.g. `7d`, `14d`, `30d`, `90d`) and optional `compare=1`.
  - For each range, compute:
    - **Current:** unique visitors (from `VisitorDay`) in the period ending today.
    - **Previous:** unique visitors in the same-length period immediately before (when `compare=1`).
  - Return payload e.g. `{ "visitors": N, "compare": { "visitors": M } }` when `compare=1`.
  - Register route (e.g. `/bo/api/metrics/visitors-range-compare/` or reuse existing with new params) in `bo/api_urls.py`.
- [x] **1.2** Confirm **orders_summary** already supports Dashboard needs:
  - Extended to support `90d`; has `range` (7d/14d/30d/90d), `compare`, and returns `net_merch_sales_cents`, `orders_paid`, `aov_cents`, and `compare.*`.

### Frontend — metrics client

- [x] **1.3** In `backoffice/src/lib/metrics.ts`:
  - Add (or extend) a function that calls the **range-aware visitors** endpoint with `range` and optional `compare`, and type the response (e.g. `VisitorsRangeCompareResponse`).
  - Ensure `getOrdersSummary` is used for Dashboard (already exists; no change unless you add a small wrapper that passes through range/compare from context).

### Frontend — Dashboard KPI components

- [x] **1.4** **Net Sales card (KpiNetSales):**
  - Switch data source from `getNetSalesWeekCompare()` to `getOrdersSummary({ range, compare: true, status: "paid" })` (or equivalent) using `useDashboardRange()`.
  - Map `summary.kpis.net_merch_sales_cents` to the main value; when `summary.compare` exists, show delta % and "vs previous period" (reuse Orders page pattern).
  - Show range label (e.g. "Last 7 days") from context (reuse same label logic as Orders or a shared helper).
- [x] **1.5** **Orders card (replace KpiFulfilledOrdersThisWeek):**
  - Rename/repurpose to "Orders Paid" (or keep label "Orders").
  - Use `getOrdersSummary({ range, compare: true, status: "paid" })` with `useDashboardRange()`.
  - Display `summary.kpis.orders_paid`; when `summary.compare` exists, show delta % and "vs previous period".
  - Remove dependency on `getFulfilledOrdersWeekCompare()`.
- [x] **1.6** **Visitors card (KpiVisitorsThisWeek):**
  - Switch to the new range-aware visitors API (from 1.1/1.3) and `useDashboardRange()`.
  - Display current-period visitors; when API returns `compare`, show delta % and "vs previous period".
  - Optionally add a "Compare to previous period" toggle (Dashboard-level) and pass `compare` into the API when enabled; if you prefer simplicity, always request compare when the endpoint supports it.
- [x] **1.7** **Dashboard range alignment:** Dashboard uses `7d | 30d | 90d`; `orders_summary` extended to accept `90d`; Dashboard stays 7d/30d/90d.

---

## Sub-step 2: Add compare / delta to more cards

- [x] **2.1** **AOV (KpiAov):**
  - Ensure it requests `getOrdersSummary({ range, compare: true, status: "paid" })` when a Dashboard compare toggle exists (or always with `compare: true`).
  - When `summary.compare` exists, show AOV delta % and "vs previous period" (same styling as Net Sales / Orders Paid).
- [x] **2.2** **Optional — Unique Customers (KpiUniqueCustomers):**
  - If extending backend: add optional `compare=1` (and possibly `date_from`/`date_to` for previous period) to `customers_summary` and return previous-period new/returning (or a single "visitors"-style count) for delta.
  - If implemented: in the component, show "vs previous period" and delta when API returns compare data.
  - **Done:** Backend `customers_summary` accepts `compare=1`, returns `compare.unique_customers`. KpiUniqueCustomers uses `SummaryKpiCard` with delta and New/Returning breakdown as children.

---

## Sub-step 3: Layout and shared components

- [x] **3.1** **Shared KPI card (presentation only):**
  - Add a presentational component, e.g. `SummaryKpiCard` in `backoffice/src/components/bo/`:
    - Props: `title`, `subtitle` (e.g. range label), `value` (string or node), optional `delta` (e.g. `{ percent: number, isPositive: boolean }`), optional `compareLabel` (e.g. "vs previous period").
  - Use it in the refactored Dashboard KPI components (Net Sales, Orders Paid, Visitors, AOV) so layout and delta styling are consistent.
- [x] **3.2** **Optional — reuse on Orders page:**
  - Replace inline KPI card markup on the Orders page with the same `SummaryKpiCard` (or a thin wrapper) so "vs previous period" and range subtitle look the same. Data still comes from each page's own fetch (Orders: local state; Dashboard: context).
  - **Done:** Net Merchandise Sales, Orders Paid, and AOV use `SummaryKpiCard`; Orders summary compare now includes `aov_cents` for AOV delta.
- [x] **3.3** **Dashboard layout:**
  - Keep or adjust the grid so the top row is: Net Sales | Orders Paid | Visitors | (existing fourth column, e.g. Top Products).
  - Ensure loading and error states still work after switching data sources; add a brief smoke test (change range, confirm numbers and deltas update).

---

## Verification (before calling Phase 1 done)

- [x] **Manual:** Changing Dashboard range (7d / 30d / 90d) updates Net Sales, Orders Paid, Visitors, and AOV (and any other range-driven KPIs).
- [x] **Manual:** When compare is enabled (or always, if you implement it that way), Net Sales, Orders Paid, AOV (and Visitors if supported) show "vs previous period" and delta % with correct sign and styling.
- [x] **Manual:** Orders page still works and still shows orders-summary–based KPIs with its own range (7d/14d/30d) and compare; no regressions.
- [x] No duplicate or conflicting metrics (e.g. Dashboard top row is orders_summary–driven; no leftover week-only endpoints for the main KPI row unless you explicitly keep one for a separate "This week" widget).
- [x] **Manual:** In backoffice run: `pnpm run lint` and `pnpm run build`; fix any errors. Then tick this box.

---

## Phase 1 status

**Implementation complete.** Verification: run the app (change range, confirm KPIs/deltas, check Orders page), then run `pnpm run lint` and `pnpm run build` in backoffice. Once verified, Phase 1 is **done**. Next: [Back Office Dashboard Roadmap](../docs/sprints/backoffice-dashboard-roadmap.md) — Phases B, C, D.

---

## Optional / later (not required for Phase 1)

- Add a **Dashboard-level "Compare to previous period"** toggle that turns `compare` on/off for all cards that support it (instead of always-on compare).
- Add **14d** to the Dashboard range selector so it matches Orders (7d / 14d / 30d / 90d) if the backend supports 14d everywhere.
- Extend **Unique Customers** with compare once the backend supports it.
- Replace more Dashboard/Orders KPI markup with `SummaryKpiCard` for lists (e.g. top countries) if you introduce a list variant of the shared component.
