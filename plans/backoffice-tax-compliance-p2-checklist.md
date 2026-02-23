# P2 — Tax Compliance: Ledger Summary, Receivables, Reconciliation Export, UBL, Simplified Invoice

Part of the **Back Office Tax Compliance Roadmap**. Depends on P1 (purchases for deductible VAT and expenses). See [docs/sprints/backoffice-tax-compliance-roadmap.md](docs/sprints/backoffice-tax-compliance-roadmap.md).

---

## Backend

- [ ] **2.1 Income vs expenses summary**
  - API: for a period, total income (from paid orders), total expenses (from purchases), VAT collected, VAT deductible, net VAT, and a simple "profit-relevant" total (revenue − cost of sales if COGS exists, or revenue − expenses). Expose in finance or tax endpoint.

- [ ] **2.2 Receivables**
  - Orders with status PENDING (or unpaid): list orders not yet paid with total and due. API: e.g. `GET /bo/api/orders/receivables/` or filter orders by unpaid with same filters as orders list.

- [ ] **2.3 Export for reconciliation**
  - Orders export: add paid_at (or created_at for paid) and a clear "reconciliation_id" or reference so user can match to bank. Optional: export format that matches common bank statement columns.

- [ ] **2.4 UBL (e-invoice) — optional**
  - Generate UBL XML for an order/invoice for PEPPOL/Dutch accounting. Separate endpoint or export option. Implement only if scope confirmed.

- [ ] **2.5 Simplified invoice (< €100) — optional**
  - If order total incl. VAT < 100: allow marking as "simplified invoice" and optionally use separate numbering or minimal template (VAT amount, supply description, your name/address, date) per Belastingdienst rules. Implement only if scope confirmed.

---

## Frontend

- [ ] **2.6 Finance page — ledger summary**
  - Section or card: income (sales), expenses, VAT collected, VAT deductible, net VAT, profit-relevant total for selected period.

- [ ] **2.7 Receivables view**
  - New view under Finance or Orders: "Receivables" — list unpaid orders/invoices with total and age; link to order detail.

- [ ] **2.8 Documents tab (optional)**
  - [backoffice/src/app/(bo)/documents/page.tsx](backoffice/src/app/(bo)/documents/page.tsx): list all documents (from orders, purchases, payroll) with filters (type, date range, linked entity). Add to NAV if desired.

- [ ] **2.9 Export**
  - "Export for reconciliation" button (Orders or Finance) that downloads CSV with order id, date, amount, payment status, reference.

---

## Verification (P2)

- [ ] Finance shows income vs expenses and net VAT; receivables list shows unpaid orders.
- [ ] Reconciliation export opens in spreadsheet and matches expected columns.
- [ ] UBL/simplified invoice implemented only if scope confirmed.

---

## P2 status

Complete all items above. Next: [P3 checklist](backoffice-tax-compliance-p3-checklist.md) (reference only).
