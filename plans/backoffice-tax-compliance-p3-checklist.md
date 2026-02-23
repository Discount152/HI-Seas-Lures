# P3 — Tax Compliance: Optional / Out of Scope

Part of the **Back Office Tax Compliance Roadmap**. This phase is **reference only** — no implementation tasks unless explicitly added later. See [docs/sprints/backoffice-tax-compliance-roadmap.md](docs/sprints/backoffice-tax-compliance-roadmap.md).

---

## Optional (implement only if needed)

- [x] **Time-tracking / mileage** — Only if you claim travel or home-office deductions and want evidence in the same system. Implemented: TimeEntry & MileageEntry models, list/create/update/delete/export CSV API, Deductions page (time + mileage, filters, export).
- [x] **Direct bank feed import** — Implemented: BankTransaction model, CSV import API, list with date/reconciled filters, Bank page (upload CSV, list transactions, show link to order/purchase). Linking (PATCH) available via API; optional UI to link from BO can be added later.

---

## Out of scope (do not build in back office)

- **Full double-entry general ledger** — Use summary view (income, expenses, VAT) only; full GL belongs in accounting software.
- **Payroll calculation engine** — Never in-app. Use dedicated tool or spreadsheet for loonheffing, social security, pension; back office only stores records and documents.

---

## P3 status

Optional items implemented: time/mileage (Deductions page) and bank transaction import (Bank page). Out-of-scope items (full GL, payroll calculation engine) remain excluded.
