# Back Office Evolution — Plan Reference

**Canonical plan:** Follow the **Back-Office Evolution Plan** in Cursor:

`C:\Users\ekfkn\.cursor\plans\back-office_evolution_plan_13ee81a8.plan.md`

That plan defines principles (no big-bang, backend first, same stack, Orders overhaul separate), current state, target direction, and **Phases 1–8**:

| Phase | Focus |
|-------|--------|
| **1** | Dashboard Rebuild (KPIs, range, shared components with Orders) |
| **2** | Customers: CLV, retention, segments |
| **3** | Products & Inventory: turnover, reorder, low-stock KPIs |
| **4** | Marketing & Promotions |
| **5** | Finance & Accounting |
| **6** | Analytics & Reports |
| **7** | Localization / Store Settings |
| **8** | User/Roles Management |

---

## Implementation artifacts (Phase 1 done)

- **[docs/sprints/backoffice-dashboard-roadmap.md](../docs/sprints/backoffice-dashboard-roadmap.md)** — Source of truth for what’s built: Dashboard, Orders, Products, Customers, Discounts, Inventory, Settings; Phases A–D (dashboard enhancements, page-by-page, shared infra, quality) are done.
- **[plans/dashboard-rebuild-phase1-checklist.md](dashboard-rebuild-phase1-checklist.md)** — Phase 1 (Dashboard Rebuild) checklist; range-aware KPIs, compare/delta, SummaryKpiCard; optional Unique Customers compare and Orders SummaryKpiCard reuse done.
- **[plans/backoffice-phases-bcd-checklist.md](backoffice-phases-bcd-checklist.md)** — B/C/D checklist (all items done), kept for reference.

When working on **Phase 2+**, use the Cursor plan for scope and deliverables; add implementation notes or new checklists under `plans/` or in the dashboard roadmap as needed.
