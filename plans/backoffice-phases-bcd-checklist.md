# Back Office Roadmap — Phases B, C, D Checklist

Actionable checklist for [Back Office Dashboard Roadmap](../docs/sprints/backoffice-dashboard-roadmap.md) Phase B (page-by-page), Phase C (shared infrastructure), Phase D (quality).  
**Status:** Phases B, C, D are **done** per the roadmap. See [Back Office Evolution plan](backoffice-evolution-plan.md) for overview and next steps.

---

## Phase C: Shared Infrastructure (do first — unblocks B/D)

### C2. Shared UI components

- [x] **C2.1** Add shared **EmptyState** component (`backoffice/src/components/ui/EmptyState.tsx`): props `icon?`, `title`, `description?`, optional `action`. Use in: Orders table, Products table, Customers table, Inventory lists, Settings sub-pages, Dashboard recent section.
- [x] **C2.2** Extract **chart polyline** helper to `backoffice/src/lib/chart-utils.ts` (or `components/ui/Sparkline.tsx`) and reuse in Orders, Products, Discounts pages (replace duplicated `polyline()`).

### C3. Currency and formatting

- [x] **C3.1** Centralize **formatCents**: remove local `formatCents` / `formatCents(cents)` from products page, discounts page, customers page, inventory page, ProductCrudPanel, CustomerDetailDrawer, ProductDetailDrawer, DashboardRecentSection; import from `@/lib/format` everywhere.

---

## Phase D: Quality and Maintenance

### D1. Error boundaries

- [x] **D1.1** Wrap main content area (Shell main slot) in `RouterErrorBoundary` or `ErrorBoundary` so a page crash doesn’t take down sidebar/topbar. Optionally add per-page boundary for critical pages.

### D2. E2E tests

- [x] **D2.1** Add **Playwright** to backoffice: `playwright.config.ts`, `e2e/smoke.spec.ts`. Run `pnpm add -D @playwright/test` in backoffice, then `pnpm test:e2e`.
- [x] **D2.2** Smoke tests: dashboard or login page loads; navigate to Orders when sidebar visible.

### D3. Accessibility

- [x] **D3.1** Add **aria-label** to icon-only or key buttons (Orders Export/Refresh, KpiLowStock link; Topbar, KpiNetSales, OrderDetailDrawer already had labels).
- [x] **D3.2** OrderDetailDrawer has aria-modal and aria-labelledby; overlay has aria-hidden. Modal/drawer focus trap can be a follow-up.

---

## Phase B: Page-by-Page Improvements

### B1. Orders page

- [x] **B1.1** **Export UX:** Clear loading state during export; success message (toast or inline) when CSV download starts.
- [x] **B1.2** **Bulk actions feedback:** After bulk status update, show success message and clear selection or refresh list.
- [x] **B1.3** **Order detail drawer:** Quick polish (loading state, error state, close on escape if not already).

### B2. Products page

- [x] **B2.1** Audit CRUD panel: image management, inline editing, archive/restore flows. Document what exists; add minor UX (e.g. save feedback, empty state in panel) if gaps.

### B3. Customers page

- [x] **B3.1** **Summary KPIs:** Display `getCustomersSummary()` in KPI cards at top of page (e.g. total customers, new this period, returning) — same pattern as Orders summary cards.
- [x] **B3.2** Customer detail drawer and search/filter already exist; ensure empty state uses shared EmptyState.

### B4. Discounts page

- [x] **B4.1** Already wired to `getDiscountsSummary` and charts; has range state. Add range selector UI (7d/30d/90d) if missing; document as done.

### B5. Inventory

- [x] **B5.1** **Low-stock on dashboard:** Add a small “Low stock” card or link on Dashboard (e.g. in row 3 or 4) that links to inventory and shows count of low-stock SKUs if available from API.
- [x] **B5.2** Scan page and movements table already exist; optional UX polish (empty state, scan feedback).

### B6. Settings page

- [x] **B6.1** Scope already defined (Staff, Activity, Product Tags) and implemented. Document in roadmap; mark B6 done.

---

## Completion order (was suggested; all done)

Phases B, C, D are complete per the [Back Office Dashboard Roadmap](../docs/sprints/backoffice-dashboard-roadmap.md). For next steps, see [Back Office Evolution plan](backoffice-evolution-plan.md) (e.g. define Phase E).
