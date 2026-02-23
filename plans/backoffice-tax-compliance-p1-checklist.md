# P1 — Tax Compliance: Purchases, Document Archive, Audit Trail, Tax Calendar, Payroll Records

Part of the **Back Office Tax Compliance Roadmap**. Depends on P0 (company settings, order invoice fields). See [docs/sprints/backoffice-tax-compliance-roadmap.md](docs/sprints/backoffice-tax-compliance-roadmap.md).

---

## Backend

- [ ] **1.1 Purchases / Expenses model**
  - New model `Purchase` (or `Expense`) in `store` or `bo`: supplier name, supplier_vat_id (optional), invoice_number (supplier’s), invoice_date, supply_date (optional), description, amount_ex_vat_cents, vat_rate_percent, vat_cents, amount_incl_vat_cents, category (e.g. stock, marketing, shipping, professional_fees), document (FileField or FK to Document), created_at, updated_at. Optional: currency.
  - API: list (filter by date, supplier, category), create, retrieve, update. Permissions `view_purchases`, `manage_purchases`. Register routes in `bo/api_urls.py`.

- [ ] **1.2 Document model (if not done in P0)**
  - Generic model: content_type, object_id, kind (outgoing_invoice, incoming_invoice, receipt, contract, payslip), file (FileField), uploaded_at. Link to Order, Purchase, or PayrollPayment.

- [ ] **1.3 Document archive**
  - Attach documents to orders (outgoing invoice), purchases (receipt/incoming invoice), and payroll. List documents by object type and date. No delete for compliance (or soft-delete with retention policy).

- [ ] **1.4 Audit trail**
  - Extend [bo/audit.py](bo/audit.py) usage: log changes to Order (invoice number, dates, status) and to Purchase via `log_action`. Ensure AuditLog is append-only (no delete API). Optionally log key financial field changes.

- [ ] **1.5 VAT report — deductible**
  - Include in VAT summary API: deductible VAT from purchases (sum of `Purchase.vat_cents` in period). Net VAT = collected (sales) − deductible (purchases). Expose in same endpoint and in export.

- [ ] **1.6 Tax calendar**
  - Model or config: deadline types (VAT return quarterly/monthly, income tax annual, payroll monthly/quarterly). Store next due dates and optional reminder (days before). API: list upcoming deadlines; optional reminder trigger (email or in-app).

- [ ] **1.7 Payroll record-keeping**
  - Models: `PayrollEmployee` (name, identifier, optional), `PayrollPayment` (employee FK, payment_date, gross_amount_cents, note, document FK for payslip). No calculation.
  - API: list employees, list payments (filter by employee, date), create payment, attach document. Permissions: `view_payroll`, `manage_payroll`.

---

## Frontend

- [ ] **2.1 Purchases tab**
  - New page [backoffice/src/app/(bo)/purchases/page.tsx](backoffice/src/app/(bo)/purchases/page.tsx): list purchases with filters (date range, supplier, category); create/edit form (supplier, invoice #, date, amount ex/incl. VAT, VAT rate/amount, category, upload receipt). Add to NAV in [backoffice/src/lib/routes.ts](backoffice/src/lib/routes.ts).

- [ ] **2.2 Document archive**
  - Order detail: list attached documents (outgoing invoice, etc.); upload/link. Purchase detail: attach receipt. Payroll payment: attach payslip. Optional: "All documents" view with filters.

- [ ] **2.3 Tax calendar**
  - In [backoffice/src/app/(bo)/tax/page.tsx](backoffice/src/app/(bo)/tax/page.tsx) or new `/tax/calendar`: list upcoming deadlines (VAT, income tax, payroll); configurable periods; simple reminder (e.g. "Due in 7 days"). Settings or Tax page: configure deadline types and next due dates.

- [ ] **2.4 Payroll tab**
  - New page [backoffice/src/app/(bo)/payroll/page.tsx](backoffice/src/app/(bo)/payroll/page.tsx): list employees; list payments (by employee, date); add payment (date, gross amount, optional note, attach payslip); document storage per payment. Add to NAV.

- [ ] **2.5 Audit trail**
  - Existing Activity (audit) log: ensure it shows order/invoice and purchase changes (target_type, detail). Extend `log_action` calls in order and purchase APIs; no UI change required if list already shows target_type and detail.

---

## Verification (P1)

- [ ] Purchase CRUD works; receipt upload and link to purchase.
- [ ] VAT report shows deductible VAT from purchases and net VAT (collected − deductible).
- [ ] Tax calendar shows next VAT/income tax/payroll deadlines; reminders configurable.
- [ ] Payroll: add employee, add payment with date and amount, attach payslip; list view and filters work.
- [ ] Audit log shows entries for order and purchase changes.

---

## P1 status

Complete all items above, then run backoffice `pnpm run lint` and `pnpm run build`. Next: [P2 checklist](backoffice-tax-compliance-p2-checklist.md).
