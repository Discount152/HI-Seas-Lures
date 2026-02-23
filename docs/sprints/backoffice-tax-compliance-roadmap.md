# Back Office Tax Compliance (Dutch BTW) — Roadmap

This roadmap implements Dutch tax (Belastingdienst) compliance in the back office. It assumes **no separate accounting software** and **no payroll provider** — the back office is the primary place for bookkeeping and tax record-keeping.

**Source of truth:** [Back Office Tax Compliance — Analysis & Sanity Check](backoffice-tax-compliance-analysis.md), especially **§6 (Gap Summary)**, **§7 (Priority)**, and **§9 (Revision: no accounting software, no payroll provider)**.

---

## 1. Overview

Phases deliver:

- **P0:** Company settings, compliant invoices (sequential number, dates, VAT per line), VAT report and export, Tax tab, document storage for outgoing invoices.
- **P1:** Purchases/expenses module, full document archive, audit trail for orders/purchases, tax calendar and reminders, payroll record-keeping (records + documents + deadlines; no calculation).
- **P2:** Minimal ledger summary (income vs expenses, VAT), receivables view, export for reconciliation, optional Documents tab, optional UBL/simplified invoice.
- **P3:** Optional / out of scope (time-tracking, bank feed, full GL, payroll calculation engine).

---

## 2. Phase summary

| Phase | Focus | Key deliverables |
|-------|--------|-------------------|
| **P0** | Invoices + VAT + company + doc archive (outgoing) | Company settings, Product VAT rate, Order invoice fields, VAT report API + export, Tax tab, Settings Company page, Orders/Finance VAT UI, outgoing invoice storage |
| **P1** | Purchases, document archive, audit trail, tax calendar, payroll records | Purchase model + API, Document model, audit log for Order/Purchase, VAT deductible from purchases, Tax calendar backend + UI, Payroll models + API + tab, Purchases tab |
| **P2** | Ledger summary, receivables, reconciliation export | Income vs expenses API, receivables API, reconciliation export, Finance ledger summary UI, Receivables view, optional Documents tab, optional UBL/simplified invoice |
| **P3** | Optional / out of scope | Time-tracking/mileage, direct bank feed; full GL and payroll calculation never in-app |

---

## 3. New tabs and routes

| Tab | Route | Purpose | Permission |
|-----|--------|---------|------------|
| **Tax** | `/tax` | VAT report, tax calendar, reminders, VAT export | `bo.view_orders` or `bo.view_finance` |
| **Purchases** | `/purchases` | Expense entries (supplier, invoice #, date, amount, VAT, category, receipt) | `bo.view_purchases` / `bo.manage_purchases` or `bo.view_finance` |
| **Payroll** | `/payroll` | Record-keeping: employees, payments, document storage, payroll deadlines | `bo.view_payroll` / `bo.manage_payroll` or `bo.view_finance` |
| **Documents** (optional, P2) | `/documents` | Global document archive (list/filter by type, date, linked entity) | Same as Orders/Finance or `bo.view_documents` |

- **Settings** gains **Company** at `/settings/company` (name, address, VAT number).
- **Finance** (`/finance`) is extended with VAT breakdown (P0) and later income vs expenses summary (P2).
- **Orders** (`/orders`) is extended with invoice number, dates, VAT columns, and link to invoice; order detail gets Invoice section and document attachments.

**NAV changes:** Add Tax, Purchases, Payroll (and optional Documents) in [backoffice/src/lib/routes.ts](../backoffice/src/lib/routes.ts).

---

## 4. Dependencies

- **P1** depends on **P0:** company settings and order invoice fields must exist for invoice generation and VAT report; document storage for outgoing invoices is introduced in P0.
- **P2** depends on **P1:** purchases are required for deductible VAT and for income vs expenses summary; document archive and tax calendar are extended in P1.
- **P3** is reference only; no implementation dependency.

---

## 5. Checklists

Concrete implementation checklists (backend, frontend, verification) are in:

- **[plans/backoffice-tax-compliance-p0-checklist.md](../../plans/backoffice-tax-compliance-p0-checklist.md)** — P0 must-have
- **[plans/backoffice-tax-compliance-p1-checklist.md](../../plans/backoffice-tax-compliance-p1-checklist.md)** — P1 important
- **[plans/backoffice-tax-compliance-p2-checklist.md](../../plans/backoffice-tax-compliance-p2-checklist.md)** — P2 useful
- **[plans/backoffice-tax-compliance-p3-checklist.md](../../plans/backoffice-tax-compliance-p3-checklist.md)** — P3 optional / out of scope

Implement in order: P0 → P1 → P2; use P3 as reference when considering future optional work.
