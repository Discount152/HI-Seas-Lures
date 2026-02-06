# Inventory / QR Phase 1 Plan

Plan for inventory foundation, QR scanning workflow, SKU aliases, and label generation. Everything below has been implemented in this session unless marked otherwise.

---

## 1. Inventory foundation (pre-session)

- Product SKU field (validation/clean)
- StockLevel and StockMovement models
- `store/inventory.py`: `create_stock_movement`, `cycle_count`, `resolve_product`, `get_or_create_stock_level`
- Six backoffice API endpoints: lookup, movements GET/POST, movement detail, levels, summary
- Migrations applied (index name length fixes, CheckConstraint in migration only)
- Frontend: inventory dashboard, levels, movements, scan pages; `InventoryScan` with html5-qrcode; nav link

**Done (order integration):** When an order’s status becomes PAID, inventory is decremented via SALE movements (one per order item) with idempotency: deterministic `movement_id` from `uuid5(order_item.id)` so webhook retries or duplicate transitions do not double-decrement. Hooked in: Stripe webhook `payment_intent.succeeded`, checkout_success (Stripe intent fallback), backoffice bulk status update.

**Not done in Phase 1:** seed-stock-levels command, populate SKUs for existing products.

---

## 2. QR payload & parser

- **Payload:** `MB|<SKU>` or plain `<SKU>`. (Phase 2 later: URL e.g. `https://domain/q/<SKU>`.)
- **Parser order:** URL (e.g. `/q/<sku>` or `?sku=`) first, then `MB|SKU`, then plain SKU.
- **Implemented:** `parseSkuFromScan()` in `backoffice/src/lib/inventory.ts`; used on scan submit and camera decode.

---

## 3. Scan workflow 1 (USB scanner / type-in)

- User types or scans into backoffice input; on **Enter** → parse SKU → lookup.
- **Unknown SKU:** Show message, do not POST.
- **Known SKU:** POST `receipt` +1 with `movement_id` (new UUID); idempotency via `movement_id`.
- **Feedback:** Green success / red error; input stays focused.
- **Debounce:** No new scan until POST returns (submit disabled while loading).
- **Optional:** UI warning if same SKU scanned within 1–2 s (implemented: 2 s warning, receipt still recorded).

**Implemented in:** `backoffice/src/components/bo/InventoryScan.tsx` (single input, Enter → parse → lookup → POST receipt).

---

## 4. Undo last scan

- **One undo only:** After a successful scan, show “Undo last scan”.
- **Action:** POST a reversing **ADJUSTMENT** with `quantity_delta = -last_delta`, same product/location, `reference_type="movement"`, `reference_id=<original_movement_id>`, new `movement_id`.
- **Block undoing an undo:** UI only — one undo per scan; button hidden after undo. No backend time-window dedupe.

**Implemented in:** `InventoryScan.tsx` — stores `lastMovement`; Undo button calls API with adjustment; cleared after undo.

---

## 5. SKU aliases

- **Model:** `ProductSkuAlias`: `sku` (unique, indexed), `product` (FK), `is_active`, `created_at`.
- **Purpose:** When SKU is edited, old SKU still resolves to the same product (old labels keep working).
- **Resolve order:** `resolve_product(sku)` checks Product.sku (case-insensitive), then active `ProductSkuAlias` by sku; returns linked product.
- **Create alias only on SKU edit:** Not in `Product.save()`. Only in the **SKU edit path** (e.g. product_update endpoint). When `sku` is changed and old value was non-empty, create `ProductSkuAlias(product=product, sku=old_sku)` in the same transaction.

**Implemented:**
- Model: `store/models.py` — `ProductSkuAlias`.
- Migration: `store/migrations/0010_add_product_sku_alias.py` (run `python manage.py migrate store`).
- `store/inventory.py`: `resolve_product()` uses Product then ProductSkuAlias (case-insensitive).
- `bo/views.py` `product_update`: accepts `sku` in PATCH; validates with `full_clean()`; on change from non-empty old SKU, creates alias in same transaction; response includes `sku`.

---

## 6. Labels (PDF)

- **Content:** Product name + SKU text + QR on each label. QR payload: `MB|<SKU>` (or plain SKU).
- **Server-side PDF** generation; staff-only endpoint.
- **Filters:** By product selection (`product_ids`), and/or low stock (`low_stock=1`, `location_id`).

**Implemented:**
- **Endpoint:** `GET /bo/api/inventory/labels.pdf`
  - Query params: `product_ids` (comma-separated), `low_stock=1`, `location_id` (default `main`). At least one of `product_ids` or `low_stock` required.
  - Returns PDF with labels (name, SKU, QR). Products without SKU skipped.
- **Stack:** reportlab + qrcode (PIL); dependencies in `pyproject.toml` (`reportlab`, `qrcode[pil]`).
- **View:** `bo/views.py` — `inventory_labels_pdf`; URL in `bo/api_urls.py`.
- **Backoffice:** "Print labels (low stock)" button on the inventory dashboard downloads the PDF (fetches with credentials, then triggers download). Helpers: `getInventoryLabelsPdfUrl()`, `downloadInventoryLabelsPdf()` in `backoffice/src/lib/inventory.ts`.

---

## 7. Summary of session changes

| Area              | What was done |
|-------------------|----------------|
| **ProductSkuAlias** | Model + migration 0010; resolve by alias in `resolve_product()`; case-insensitive match. |
| **product_update** | Accepts `sku`; creates alias when SKU changed from non-empty value; validation via `full_clean()`. |
| **Parser**        | `parseSkuFromScan()` in `backoffice/src/lib/inventory.ts` (URL → MB\|SKU → plain). |
| **Scan page**     | Single input, Enter → parse → lookup → POST receipt +1; debounce; green/red feedback; same-SKU warning. |
| **Undo**          | One undo: POST adjustment with `reference_type="movement"`, `reference_id`; button hidden after use. |
| **PDF labels**    | `GET .../inventory/labels.pdf` with `product_ids` and/or `low_stock=1`; reportlab + qrcode. Dashboard button "Print labels (low stock)" downloads PDF. |
| **Order → PAID**  | `apply_order_paid_inventory(order)` in `store/inventory.py`. Called from Stripe webhook, checkout_success, backoffice bulk status. Idempotent per order item via `movement_id = uuid5(order_item.id)`. |

---

## Commands to run (one-time)

```bash
cd C:\dev\myshop
poetry lock
poetry install
poetry run python manage.py migrate store
```

(Or use your existing venv and `python manage.py migrate store`.)
