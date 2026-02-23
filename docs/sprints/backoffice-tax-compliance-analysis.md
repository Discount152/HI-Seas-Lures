# Back Office Tax Compliance (Dutch BTW) — Analysis & Sanity Check

This document analyzes the ChatGPT-generated list of Dutch tax (Belastingdienst) requirements for the back office, checks it against official sources, and maps it to the current HI-Seas-Lures back office. It recommends what to **agree**, **change**, **add**, **remove**, and **phase**.

---

## 1. What’s Correct (Agree — Verified)

The following are **accurate** and aligned with Belastingdienst / Dutch law:

- **7-year retention** for basic data (ledger, stock, payroll, purchase/sales records) — [business.gov.nl](https://business.gov.nl/regulations/keeping-business-records/), KVK.
- **10-year retention** for immovable-property-related data (and Union e‑commerce scheme) — confirmed.
- **Mandatory invoice fields** (supplier/customer details, VAT IDs, invoice number, dates of issue and supply, description, quantity, unit price, discounts, VAT rate and amount, totals ex/incl. VAT) — [Belastingdienst invoice requirements](https://www.belastingdienst.nl/wps/wcm/connect/bldcontenten/belastingdienst/business/vat/vat_in_the_netherlands/vat_administration/invoice_requirements), [business.gov.nl](https://business.gov.nl/regulation/invoice-requirements/).
- **Sequential invoice numbers** — required; no gaps in sequence in practice.
- **VAT rates 0 %, 9 %, 21 %** — [government.nl](https://www.government.nl/topics/vat/vat-rates-and-exemptions): 21 % standard, 9 % reduced (e.g. food, books, some services), 0 % for exports and certain cross-border supplies.
- **Tagging products/services by VAT rate** so the system can aggregate VAT per rate and support returns — correct and necessary.
- **Document archive** (invoices, contracts, correspondence) linked to transactions — correct.
- **Audit trail** of changes to invoices/records — correct for audits.
- **Cross-border**: customer VAT number, reverse-charge, zero-rated supplies, intra-EU vs export — all relevant for EU/non-EU sales.

**Simplified invoices (add):**  
For invoices **under €100 (incl. VAT)** the Netherlands allows a **simplified invoice** with fewer fields (VAT amount, nature of supply, your name/address, date). The ChatGPT text doesn’t mention this; it’s useful to add so you can treat small orders differently (e.g. no full invoice number sequence for tiny amounts if you use the simplified regime).

---

## 2. What to Change or Nuance

- **“Immutable” audit trail**  
  The idea is right; “immutable” in practice means: append-only log, no edits/deletes of past entries, and (optionally) integrity checks. You don’t need blockchain; a normal append-only `AuditLog` with no update/delete is enough. **Change:** describe it as “append-only, no deletion or alteration of past entries” rather than “immutable” if that word causes confusion.

- **Invoice issuance deadline**  
  ChatGPT doesn’t mention it; official rules say: issue the invoice **by the 15th of the month following the supply** (Belastingdienst). **Add** this to “Invoice management” and, if you build reminders, tie them to this deadline.

- **Tax calendar**  
  “Quarterly VAT returns, annual income tax, payroll” is right. **Change:** make it configurable (e.g. small companies can be monthly VAT filers). So: “configurable tax calendar (VAT period, income tax, payroll deadlines).”

- **General ledger / cash-flow**  
  For a small webshop, “full general ledger” often means integrating with a bookkeeping package (e.g. Twinfield, Exact, Moneybird) rather than building a double-entry ledger inside the back office. **Nuance:** “Support for ledger-style data (receivables, payables, bank-like transactions) and/or export/API for accounting software” is enough; building a full GL inside the app is optional.

---

## 3. What to Add (Gaps in the ChatGPT Response)

- **Simplified invoices (&lt; €100)**  
  As above: document and, if applicable, support simplified invoice format for small amounts.

- **Invoice date vs supply date**  
  Explicitly require **supply date** (or “date of supply”) in addition to invoice date; Belastingdienst requires it when different from invoice date.

- **Your business and VAT ID on every outgoing invoice**  
  Stored once in settings (company name, address, VAT number) and printed on every generated invoice.

- **Export formats**  
  Add **UBL (PEPPOL)** if you or your accountant use e-invoicing; many Dutch accounting systems accept UBL. CSV/Excel is already in scope.

- **Data portability / long-term retention**  
  “Export or retain data for 7+ years even if you change providers” — add: structured export (e.g. JSON/CSV of orders, invoices, VAT summary) plus a note that cloud backups/archiving should be part of operational policy.

---

## 4. What to Remove or De-prioritise (For This Back Office)

*If you have **no** accounting software and **no** payroll provider, see **§9** for a revised view; some of the items below are then promoted (e.g. purchases, payroll record-keeping).*

- **Payroll module inside the back office**  
  Payroll is highly regulated and usually handled by dedicated payroll providers or accountants. **Recommendation:** don’t build payroll in the back office; at most add a “Payroll” area that links to external payroll or holds reminders/deadlines and a pointer to where payroll records are kept. **Remove** “full payroll records (gross, social security, payroll tax)” from in-app scope; **keep** “payroll reminders / deadlines” if useful.

- **Time-tracking & travel / mileage**  
  Only needed if you claim travel or home-office deductions and want evidence in the same system. For a typical product webshop this is often handled in a separate process or spreadsheet. **Recommendation:** **de-prioritise** unless you explicitly need it; otherwise leave as “optional later” or “link to external records.”

- **Full general ledger (double-entry) inside the app**  
  Building a real GL (chart of accounts, journal entries, trial balance) is a large project. **Recommendation:** **don’t build a full GL**; instead: (1) ensure orders/invoices export with all VAT and totals, (2) add “accounts receivable” style views (outstanding per order/invoice), (3) integrate or export to accounting software for the actual ledger.

- **Bank/payment gateway integration**  
  “Link to bank and payment processors to reconcile” is good in theory. In practice, Stripe (or similar) already gives you payment status; bank feeds are usually done in the accounting package. **Recommendation:** **keep** “reconcile orders with payment status (e.g. Stripe)” in scope; treat “direct bank feed” as optional or for the accounting software.

---

## 5. What to Leave As-Is

- Structured data capture (invoice + sales record categories + expense tracking concept).
- Document archive and long-term storage policy (7/10 years).
- Dashboard with revenue, expenses, VAT per rate, net VAT, margins, receivables, stock.
- Filters and search (date, customer, supplier, VAT rate, status, category).
- Tax calendar and reminders (with the “configurable” nuance above).
- Exports (CSV/Excel, and UBL if needed).
- API or integration with Dutch accounting software.
- Cross-border fields (customer VAT ID, reverse-charge, zero-rated, intra-EU vs export).

---

## 6. Current Back Office vs Required (Gap Summary)

| Area | You have now | Missing for Dutch tax |
|------|----------------|------------------------|
| **Orders** | Order id, created_at, status, customer/shipping, subtotal, discount, shipping, total (all in cents), Stripe id; OrderItem: product name, unit price, quantity, line total | **Invoice number** (sequential), **invoice date**, **supply date**, **your company + VAT ID**, **customer VAT ID** (optional), **VAT rate per line**, **VAT amount per line**, **total ex VAT / VAT / incl. VAT**; optional simplified-invoice handling (&lt; €100) |
| **Products** | Name, price, SKU, etc. | **VAT rate (or category)** per product (0 / 9 / 21 %) |
| **Finance** | Revenue, COGS (placeholder), gross profit, **tax_cents = 0**, orders count, daily series | **VAT collected per rate**, **VAT paid (purchases)**, **net VAT payable**, real tax from data |
| **Exports** | Orders CSV (no invoice number, no VAT columns) | **VAT columns**, **invoice number**, **supply date**; optional **UBL**; **VAT summary report** (turnover per rate, deductible VAT, net VAT) |
| **Documents** | — | **Document archive** (store/link invoices, receipts, contracts); link to order/invoice |
| **Audit** | AuditLog for staff actions (append-only) | Extend to **invoice/order changes** (who changed what, when); ensure **no delete** of log entries |
| **Purchases/Expenses** | — | **Purchase/expense module** (supplier, invoice #, date, amount, VAT, category, receipt link) or at least **export-friendly structure** for bookkeeping |
| **Inventory** | Stock, movements, levels | Already “stock records”; ensure **cost/valuation** and **retention** policy |
| **Tax calendar** | — | **Deadlines** (VAT return, income tax, payroll); **reminders** |
| **Settings** | Regions (stub) | **Company details** (name, address, **VAT number**) for invoices |

---

## 7. Recommended Priority (Phasing)

- **P0 (Must-have for compliant invoices and VAT)**  
  - Company settings: name, address, VAT number.  
  - Order/invoice: sequential **invoice number**, **invoice date**, **supply date** (default = order/paid date).  
  - **VAT rate per product** (0 / 9 / 21 %) and **VAT amount per line**; totals ex VAT, VAT, incl. VAT on order.  
  - **Customer VAT ID** (optional field) for B2B / intra-EU.  
  - **Finance/VAT report**: turnover and VAT per rate; net VAT (and later: deductible from purchases).  
  - **Export**: orders/invoices CSV including all VAT and invoice fields; optional VAT summary export.

- **P1 (Important for audits and retention)**  
  - **Document archive**: attach/link PDFs (e.g. generated invoices, receipts) to orders; 7-year retention policy (storage + backup).  
  - **Audit trail**: log changes to orders/invoices (and optionally key financial data); append-only, no deletion.  
  - **Tax calendar**: VAT and income tax deadlines; simple reminders (email or in-app).

- **P2 (Useful but can follow)**  
  - **Purchases/expenses**: simple module or structured export (supplier, invoice #, date, amount, VAT, category, receipt).  
  - **UBL export** for e-invoicing if required.  
  - **Accounting integration** (API or export format for Dutch software).  
  - **Simplified invoice** flow for orders &lt; €100 if you use that regime.

- **P3 (Optional / out of scope for now)**  
  - Full general ledger inside the app (rely on accounting software).  
  - Payroll inside the app (only reminders/deadlines if needed).  
  - Time-tracking / mileage (only if you need it for deductions).  
  - Direct bank feed (leave to accounting software).

---

## 8. One-Line Summary

**Agree:** Retention (7/10 years), mandatory invoice fields, sequential invoice numbers, VAT rates 0/9/21, product VAT tagging, document archive, audit trail, dashboard and filters, tax calendar, exports, cross-border fields.  
**Add:** Simplified invoice (&lt; €100), supply date, invoice issuance deadline (15th), company/VAT in settings, UBL, data portability.  
**Change/Nuance:** “Immutable” → append-only; tax calendar configurable; GL/cash-flow as “export + accounting integration” rather than full in-app ledger.  
**Remove/De-prioritise:** Full payroll and full GL in-app; time/travel unless needed; direct bank feed in-app.  
**Leave as-is:** Rest of the structure (Sales, Purchases, Inventory, Tax modules and how to view them).

If you want, next step can be a **concrete implementation checklist** (DB fields, API, and BO UI) for P0 only, aligned with your Back-Office Evolution plan and existing Orders/Finance pages.

---

## 9. Revision: No Accounting Software, No Payroll Provider

If you **do not** use separate accounting software or a payroll provider/accountant, the back office becomes the **primary place** for bookkeeping and tax record-keeping. The analysis above still holds for what the Belastingdienst requires; the changes below are about **what to build in-app** and **what to prioritise**.

### 9.1 What changes

| Topic | Previous recommendation | Revised (no external accounting/payroll) |
|-------|-------------------------|-----------------------------------------|
| **General ledger / bookkeeping** | “Don’t build full GL; export to accounting software.” | You need **one place** to see the numbers. Build a **minimal in-app summary**: income (sales) by period, expenses by period, **VAT collected per rate**, **VAT deductible** (from purchases), **net VAT**, and a simple **profit-relevant view** (revenue − costs). No need for full double-entry (debits/credits, chart of accounts); do need **tax-ready reports** and exports you can use yourself for VAT returns and income tax. |
| **Purchases / expenses** | P2 (“useful but can follow”). | **Move to P1** (or late P0). Without accounting software, **expenses** are how you record deductible VAT and costs for income tax. You need a **purchases/expenses module** in the back office: supplier, invoice #, date, amount ex/incl. VAT, VAT rate/amount, category, and **link to receipt/document**. Export to CSV/Excel for your own records is not enough if you have no other system; the app should be the **source of truth** for “what we spent and what VAT we can deduct.” |
| **Payroll** | “Don’t build payroll; only reminders/deadlines; keep records elsewhere.” | You still **must keep** payroll records for 7 years and meet deadlines. Build **payroll record-keeping** in the back office: **not** the calculation of wages, taxes, or social security (that remains complex and regulated—use a spreadsheet or a dedicated small tool if needed). In-app: **list of employees**, **payment dates**, **gross amount per payment**, and **document storage** (attach payslips, tax documents). Plus **payroll tax calendar** (deadlines) and reminders. So: **Payroll = records + documents + deadlines**, not a payroll *calculation* engine. |
| **VAT returns** | “Export for accountant / software.” | **You** will fill in the Belastingdienst forms. The back office must produce **VAT reports that are ready to use**: turnover per VAT rate (1a, 1b, 1c, etc.), deductible VAT (from purchases), net VAT. Export to CSV/Excel (and optionally a format that mirrors the tax form) so you can copy or upload. **Tax calendar** with VAT (and income tax) deadlines is **more important**—you have no accountant to remind you. |
| **Document archive** | P1. | **Critical**. You are the only one retaining documents. **Document archive** (invoices sent, invoices received, receipts, contracts, bank statements) linked to orders/expenses/payroll must be **robust and part of P0/P1**, with a clear 7-year retention and backup policy. |
| **Bank / reconciliation** | “Reconcile with Stripe; bank feed optional for accounting software.” | Without accounting software, you may reconcile in a spreadsheet. The back office should **export orders with payment status** (paid date, amount, reference) so you can match to bank statements. A simple **receivables** view (unpaid invoices / orders) helps. **No need** to build bank-statement import in the app; “export that supports reconciliation” is enough. |
| **Accounting integration** | P2 (API/export for Dutch accounting software). | **De-prioritise** as “integration with external package”; **keep** “export in formats we can use ourselves” (CSV, Excel, VAT summary). If you later adopt accounting software, the same exports can feed it. |

### 9.2 What does *not* change

- **Do not** build a full **payroll calculation** engine (loonheffing, social security, pension) in the back office—too regulated and error-prone; use a dedicated tool or spreadsheet for the maths, and use the back office for **recording** and **storing** the results and documents.
- **Do not** build full **double-entry bookkeeping** (chart of accounts, journal entries, trial balance) unless you explicitly want it; a **summary view** (income, expenses, VAT, profit-relevant totals) is enough for VAT and income tax when you have no accountant.
- **Do not** add **bank feed import** as a must-have; manual reconciliation via exports is acceptable when you have no accounting software.

### 9.3 Revised priority (no accounting software, no payroll provider)

- **P0 (Must-have)**  
  - Unchanged: company settings (name, address, VAT number), sequential invoice number, invoice/supply date, VAT per product and per line, customer VAT ID (optional), Finance/VAT report (turnover and VAT per rate; net VAT from sales).  
  - **Add:** **VAT report export** that is **ready for your own VAT return** (turnover per rate, deductible VAT from purchases once you have that data).  
  - **Add:** **Document archive** for **outgoing invoices** (and link to order) so you have one place to store and retain them.

- **P1 (Important)**  
  - **Purchases/expenses module**: supplier, invoice #, date, amount ex/incl. VAT, VAT rate/amount, category, receipt attachment. Needed for **deductible VAT** and **income tax** when you have no other system.  
  - **Document archive** extended: incoming invoices, receipts, contracts; link to expenses and orders; 7-year retention policy.  
  - **Audit trail** for orders/invoices and key financial changes; append-only.  
  - **Tax calendar**: VAT (configurable period), income tax, **payroll** deadlines; reminders (email or in-app).  
  - **Payroll record-keeping**: list of employees, payment date and gross amount per payment, **document storage** (payslips, etc.); **no** payroll calculation in-app.

- **P2 (Useful)**  
  - **Minimal “ledger” summary** in-app: income (sales) vs expenses by period, VAT collected vs deductible vs net, profit-relevant total (revenue − cost of sales − other costs if you track them).  
  - **Receivables view**: unpaid / partially paid orders or invoices.  
  - **Export** that supports **reconciliation** (orders + payment status + amounts) for your own bank reconciliation.  
  - UBL, simplified invoice (&lt; €100), and any future accounting-software integration.

- **P3 (Optional)**  
  - Full double-entry GL, time-tracking/mileage, direct bank feed.

### 9.4 One-line summary (no accountant / no accounting software)

**Build in-app:** Invoices + VAT (P0); **purchases/expenses** and **document archive** as **core** (P1); **payroll record-keeping** (records + documents + deadlines, no calculation) (P1); **tax-ready VAT report** and **tax calendar** so you can do your own returns; a **simple income vs expenses + VAT summary** so you have one place for the numbers (P2). **Do not build:** payroll calculation engine, full double-entry GL, or bank feed; **do** provide exports and document storage so you can retain and use everything for 7 years and for the Belastingdienst without external accounting software.
