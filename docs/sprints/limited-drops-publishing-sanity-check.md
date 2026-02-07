# Limited Drops Publishing + Release Date + Home Card + BO Row Toggles — Sanity Check

**Do not implement yet.** This doc records agree/disagree/add/remove/change/leave only.

---

## Agree

- **Constraints:** Minimal layout changes, auth/CSRF as-is, BO staff-only — correct.
- **Draft/Publish workflow:** New products default `is_published=False`; storefront only shows `is_published=True` and `is_archived=False` — correct.
- **Limited Drops page:** Only published, not archived, limited; sort by release date with Newest/Oldest dropdown matching Shop dropdown + `setupDropdown` — correct.
- **Release date (Option B):** `limited_drop_released_at`; set on transition into “live limited drop”; unpublish keeps date; republish sets to now — correct.
- **Product.save() transition logic:** Load previous row with `.only(...)`, compare old_live vs new_live, set `limited_drop_released_at` when entering live — correct.
- **Archiving forces is_published=False:** Server truth; product_archive must set both — correct.
- **Publishing archived rejected:** 400 with structured `error: "archived"`, `detail: "Unarchive first."` — correct.
- **is_archived not in PATCH:** Only archive/unarchive endpoints; no generic PATCH of `is_archived` — matches current BO (product_patch does not allow is_archived).
- **Storefront filtering:** All listing views add `is_published=True`; product detail 404 if archived or unpublished — correct.
- **Limited Drops sort:** Default newest; query `order by -limited_drop_released_at, -id` / `limited_drop_released_at, id`; handle nulls — correct.
- **Sort dropdown:** Same HTML/classes as Shop dropdown; IDs `limitedSortDropdownBtn`, `limitedSortDropdown`; links `?sort=newest&page=1` / `?sort=oldest&page=1`; preserve `sort` in pagination; add `setupDropdown('limitedSortDropdownBtn', 'limitedSortDropdown')` in base — correct and safe (no-op when elements missing).
- **Homepage card:** Random limited drop per request; use primary image; image → product detail, button → Limited Drops page — correct.
- **BO row toggles:** Two columns (Published, Limited Drop); PATCH on click; spinner only; disable while saving; optimistic update, rollback on error — correct.
- **Open panel on publish failure:** If backend returns 400 with `error: "archived"`, open ProductCrudPanel for that product (`setSelectedProductId(productId)`; `setPanelOpen(true)`) — matches current page API (productId, panelOpen, openEdit(id)).
- **ProductCrudPanel:** Add Published and Limited Drop toggles; create defaults False/False — correct.
- **Tests:** Cover transition logic, archiving forces unpublished, reject publish when archived, storefront filters — correct.

---

## Add

**1) product_archive must persist is_published=False**

- Currently `product_archive` does `product.is_archived = True` and `product.save(update_fields=["is_archived"])`. It does not set `is_published=False`.
- **Add:** In `product_archive`, set `product.is_published = False` before save and use `product.save(update_fields=["is_archived", "is_published"])` (once `is_published` exists). Alternatively enforce in `Product.save()` so any path that sets `is_archived=True` clears `is_published`; then archive can save both fields so payloads stay correct.

**2) Persisting limited_drop_released_at when product_patch updates is_published / is_limited_drop**

- `product_patch` uses `product.save(update_fields=updated_fields)`. If transition logic in `Product.save()` sets `limited_drop_released_at`, that field must be persisted.
- **Add:** When `product_patch` updates `is_published` or `is_limited_drop`, either (a) call `product.save()` without `update_fields` so full save runs and `Product.save()` can persist `limited_drop_released_at`, or (b) after `save(update_fields=...)`, if the instance’s `limited_drop_released_at` was set in `save()`, call `product.save(update_fields=["limited_drop_released_at"])`. Option (a) is simpler: for PATCH that touches `is_published` or `is_limited_drop`, run full `product.save()` (no `update_fields`) so transition logic and any `limited_drop_released_at` update are written.

**3) Null release date ordering**

- Prompt says “Handle null release dates safely” and “fallback secondary ordering by created_at/id”.
- **Add:** Use explicit nulls-last ordering so products without `limited_drop_released_at` don’t mix unpredictably. In Django: `order_by(F('limited_drop_released_at').desc(nulls_last=True), '-id')` for newest, and ascending with `nulls_last=True` (or equivalent) for oldest. Confirm behavior on SQLite/Postgres.

**4) Primary image on storefront for homepage card**

- BO has `_primary_image_url(product, request)`. Storefront product detail builds an image list (Product.image then gallery); there is no single “primary_image_url” in template context.
- **Add:** For the random limited drop card, either (a) add a `primary_image_url` (or similar) to the product in the home view context (e.g. first image from product.image or gallery, optionally absolute URL), or (b) add a property/helper on Product or in the view that returns the same rule (Product.image first, then gallery is_primary, then first by sort_order). Document which rule is used so it matches BO.

**5) show_limited_drop vs “has any published limited drop”**

- Currently `show_limited_drop` comes from `settings.LIMITED_DROP_ENABLED` (context_processors).
- **Add:** Decide and document: (a) keep `show_limited_drop` as a feature flag and only show the homepage card / pass `random_limited_drop` when the flag is True, or (b) derive `show_limited_drop` from “there is at least one published, non-archived, limited drop” and use that to show the card and pick a random one. Either way, the home view should pass a `random_limited_drop` (or similar) when the card should be shown, so the template can use the product’s primary image and link to product detail.

**6) Limited Drops template and URL**

- `limited` view currently returns `coming_soon`. Implementation will need a real template (e.g. `store/limited.html`) with product grid, pagination, and sort dropdown. URL is already `store:limited` — no change.

**7) ProductCrudPanel props**

- Panel is called with `isOpen={panelOpen}`, `productId={selectedProductId}`, `onClose={closePanel}`, `onSave={...}`. Opening for a product is `setSelectedProductId(id)`; `setPanelOpen(true)`. Prompt’s “setSelectedProductId(productId); setPanelOpen(true)” is correct.

---

## Disagree / Change

- **None.** The plan is consistent with the codebase.

---

## Remove

- Nothing to remove.

---

## Leave

- **Phase 2 / optional work:** Not in scope for this prompt; leave as-is.
- **Existing BO list/detail payload:** Add `is_published`, `is_limited_drop`, `limited_drop_released_at`; keep existing fields. Types and `ProductWritePayload` in backoffice need to include the new fields for PATCH and list/detail.
- **Backoffice `ProductWritePayload`:** Add `is_published?: boolean` and `is_limited_drop?: boolean`. Do not allow client to set `limited_drop_released_at`.

---

## Implementation checklist (for reference only; do not implement yet)

- [ ] **Models:** Add `is_published`, `is_limited_drop`, `limited_drop_released_at` to Product; data migration set `is_published=True` for existing.
- [ ] **Product.save():** Enforce `is_archived=True` → `is_published=False`; detect live limited-drop transition and set `limited_drop_released_at`.
- [ ] **product_archive:** Set `is_published=False` and save both fields (with update_fields).
- [ ] **product_patch:** Allow `is_published`, `is_limited_drop`; reject publish when `is_archived=True` (400 `error: "archived"`); do not allow `is_archived` or `limited_drop_released_at` in PATCH; when updating is_published/is_limited_drop, full save so transition logic persists.
- [ ] **BO payloads:** Include `is_published`, `is_limited_drop`, `limited_drop_released_at` in list and detail.
- [ ] **Storefront views:** Add `is_published=True` (and keep `is_archived=False`) to home featured, product_list, shop, related products, search, etc.; product_detail 404 if archived or not published.
- [ ] **Limited view:** Replace stub with query (published, not archived, limited); sort by release date (newest/oldest, nulls last); pagination; template with grid + sort dropdown; wire `setupDropdown` in base.
- [ ] **Home view:** When showing limited card, select random limited drop (published, not archived, limited); pass product (and primary image URL) for card; keep or derive `show_limited_drop`.
- [ ] **Home template:** Limited card uses product primary image and links (image → product detail, button → limited page).
- [ ] **BO products page:** Add Published and Limited Drop toggle columns; per-row saving state and spinner; PATCH on toggle; on 400 with `error: "archived"` open panel for that product.
- [ ] **ProductCrudPanel:** Add Published and Limited Drop toggles; create defaults False, False; load/save with API.
- [ ] **Tests:** Transition logic, archive forces unpublished, reject publish when archived, storefront filters.
