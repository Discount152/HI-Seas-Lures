# P0 — Tax Compliance: Invoices, VAT, Company, Document Archive (Outgoing)

Part of the **Back Office Tax Compliance Roadmap**. See [docs/sprints/backoffice-tax-compliance-roadmap.md](docs/sprints/backoffice-tax-compliance-roadmap.md) and [docs/sprints/backoffice-tax-compliance-analysis.md](docs/sprints/backoffice-tax-compliance-analysis.md).

---

## Backend

- [ ] **1.1 Company settings**
  - Add storage for company name, address, VAT number (e.g. new model `CompanySettings` in `bo` or key-value in existing settings).
  - Expose via BO API: `GET/PATCH /bo/api/settings/company/` (or under existing settings). Used for invoice generation and Tax report header.

- [ ] **1.2 Product VAT rate**
  - Add `vat_rate` (or `vat_category`) to [store/models.py](store/models.py) `Product`: choices 0, 9, 21 (percent). Migration; default 21.
  - Backoffice product form: allow editing VAT rate (covered in Frontend).

- [ ] **1.3 Order / Invoice fields**
  - Add to `Order`: `invoice_number` (unique, sequential; string or int), `invoice_date` (date, nullable), `supply_date` (date, nullable), `customer_vat_id` (CharField, blank).
  - Logic: when order becomes PAID, assign next sequential invoice number and set invoice_date/supply_date (e.g. to payment/created date) if not set.
  - Add to `OrderItem`: `vat_rate_percent` (int, 0/9/21), `vat_cents` (VAT amount for line). Optionally `unit_price_ex_vat_cents` if not derived. On order creation/checkout, copy product VAT rate to line and compute VAT per line.
  - Add to `Order` (or derive): `subtotal_ex_vat_cents`, `total_vat_cents`; keep `total_cents` as incl. VAT. Ensure checkout and order totals use these consistently.

- [ ] **1.4 Invoice number sequence**
  - Implement sequential numbering (per-year or global; no gaps). Store next number (e.g. in `CompanySettings` or `InvoiceSequence` model) and assign on order paid or first invoice generation.

- [ ] **1.5 Finance / VAT report API**
  - Extend or add endpoint (e.g. `GET /bo/api/pages/finance/vat-summary/` or extend `finance_summary`) to return: turnover per VAT rate (0, 9, 21), total VAT collected per rate, net VAT (from sales). Period filter (range). P1 will add deductible VAT from purchases.

- [ ] **1.6 Orders export**
  - Extend [bo/views.py](bo/views.py) `orders_export_csv` to include: `invoice_number`, `invoice_date`, `supply_date`, `customer_vat_id`, per-line or per-order VAT rate and VAT amount, totals ex VAT and incl. VAT.

- [ ] **1.7 VAT report export**
  - New endpoint or same finance endpoint: export VAT summary (turnover per rate, VAT per rate, net VAT) as CSV/Excel for VAT return.

- [ ] **1.8 Outgoing invoice document storage**
  - Define where generated invoice PDFs (or links) are stored. Option A: `Document` model (content_type, object_id, kind, file). Option B: path/URL table linked to Order. Link each generated invoice to the order; document 7-year retention policy.

---

## Frontend

- [ ] **2.1 Settings — Company**
  - New Settings section "Company" at [backoffice/src/app/(bo)/settings/company/page.tsx](backoffice/src/app/(bo)/settings/company/page.tsx): form for company name, address, VAT number. Load/save via new API.
  - Add to [backoffice/src/app/(bo)/settings/page.tsx](backoffice/src/app/(bo)/settings/page.tsx) SETTINGS_SECTIONS.

- [ ] **2.2 Products — VAT rate**
  - Product create/edit form in back office: add VAT rate dropdown (0%, 9%, 21%). Persist to `Product.vat_rate`.

- [ ] **2.3 Orders list and detail**
  - Orders list: show `invoice_number`, `invoice_date` (or supply_date).
  - Order detail: show invoice number, dates, customer VAT ID, VAT breakdown (per line and totals). Add "Generate invoice PDF" or "View invoice" using company settings + order data (HTML/PDF or link to stored document).

- [ ] **2.4 Finance page**
  - Extend [backoffice/src/app/(bo)/finance/page.tsx](backoffice/src/app/(bo)/finance/page.tsx) to show VAT breakdown (turnover per rate, VAT collected per rate, net VAT from sales). Use new VAT summary API. Add "Export VAT report" button.

- [ ] **2.5 Tax tab (new)**
  - New page [backoffice/src/app/(bo)/tax/page.tsx](backoffice/src/app/(bo)/tax/page.tsx): VAT report (same data as Finance VAT section), period selector, "Export for VAT return" (CSV). Placeholder for Tax calendar (P1).
  - Add to NAV in [backoffice/src/lib/routes.ts](backoffice/src/lib/routes.ts) (e.g. label "Tax", icon Calendar or FileText, permission `bo.view_finance` or `bo.view_orders`).

- [ ] **2.6 Document archive — outgoing only**
  - From Order detail: "Attach invoice" or "View/Download invoice" that stores or retrieves the generated invoice document and links it to the order. No separate Documents tab in P0.

---

## Verification (P0)

- [ ] Company settings save and load; appear on generated invoice.
- [ ] New order (paid) gets sequential invoice number and dates; order detail shows VAT per line and totals ex/incl. VAT.
- [ ] Product VAT rate saves; new orders get line-level VAT from product.
- [ ] Finance and Tax pages show VAT per rate and net VAT; export produces CSV usable for VAT return.
- [ ] Orders CSV export includes invoice number, dates, VAT columns.
- [ ] Generated invoice PDF (or HTML) contains all Belastingdienst-required fields (company, customer, VAT ID, dates, description, quantity, unit price, discounts, VAT rate and amount, totals).

---

## P0 status

Complete all items above, then run backoffice `pnpm run lint` and `pnpm run build`. Next: [P1 checklist](backoffice-tax-compliance-p1-checklist.md).
