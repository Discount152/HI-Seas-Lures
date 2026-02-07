# Limited Drops Publishing Prompt (v2) — Sanity Check

**Do not implement yet.** Agree / disagree / add / remove / change / leave only.

---

## Agree

- **Constraints:** No layout/aesthetic changes beyond minimal wiring; BO auth 401/403; CSRF on all BO writes — correct.
- **Draft/Publish:** New products default `is_published=False`; storefront only shows `is_published=True` and `is_archived=False` — correct.
- **Limited Drops:** Product can be limited while unpublished; Limited Drops page filter and sort (newest/oldest by release date, dropdown matches Shop + `setupDropdown`) — correct.
- **Release date (Option B):** Set on transition into live limited drop; unpublish keeps date; republish sets to now — correct.
- **Product.save():** Force `is_published=False` when `is_archived=True`; load previous row with `.only(...)`, old_live vs new_live, set `limited_drop_released_at` when entering live — correct.
- **Storefront filters:** All listings `is_archived=False` and `is_published=True`; product detail 404 if archived or unpublished; Limited Drops query with all three conditions — correct.
- **Sorting:** Default newest; `F("limited_drop_released_at").desc(nulls_last=True)`, `-id` / `.asc(nulls_last=True)`, `id`; pagination preserves `sort` — correct.
- **Dropdown:** Same structure/classes as Shop; IDs `limitedSortDropdownBtn`, `limitedSortDropdown`; links and base JS — correct and safe when elements missing.
- **Homepage card always present:** If at least one published limited drop → random product, primary image, image → product detail; if none → static placeholder, no product link; “View limited” always → Limited Drops page — correct and removes need for a separate “show card” flag.
- **Primary image rule:** Product.image → gallery primary (is_primary=True) → first by sort_order — matches BO; expose as `primary_image_url` on product or `limited_drop_image_url` in context — correct.
- **Placeholder:** Static image when no product; use existing convention (see Agreed spec below).
- **Archive endpoint:** Set both `is_archived=True` and `is_published=False`, save both (update_fields or full save) — correct.
- **PATCH:** Allow `is_published`, `is_limited_drop`; do not allow `limited_drop_released_at` or `is_archived`; reject publish when archived with 400 `error: "archived"` — correct.
- **Persistence:** When PATCH touches `is_published` or `is_limited_drop`, prefer `product.save()` without `update_fields` so transition logic in `save()` persists `limited_drop_released_at` — correct.
- **BO row toggles:** Two columns; optimistic update; replace toggle with spinner while saving; rollback on error; on 400 `error: "archived"` open panel for that product — correct.
- **ProductCrudPanel:** Published + Limited Drop toggles; create defaults False/False — correct.
- **Acceptance criteria:** Aligned with the implementation steps.

---

## Add

**1) Placeholder image path**

- Prompt suggests `store/static/store/img/limited-drop-placeholder.jpg`. The project currently uses `store/static/store/images/` (e.g. logo, banner). Prefer `store/static/store/images/limited-drop-placeholder.jpg` (or `.png`) for consistency unless you intentionally introduce an `img/` folder.

**2) Django Random**

- For “pick a random limited drop”: use `from django.db.models.functions import Random` and `qs.order_by(Random()).first()`. Works on SQLite and Postgres. No change to prompt; just confirming.

**3) Primary image on storefront**

- Product model has `image` and `gallery_images` (ProductImage with `is_primary`, `sort_order`). There is no `primary_image_url` on Product today. Implementation can either add a property on Product (same rule as BO) or compute in the home view and pass `limited_drop_image_url` (or attach to a `limited_drop_product` in context). Prompt’s “Expose either limited_drop_product.primary_image_url or provide limited_drop_image_url in context” covers both.

**4) show_limited_drop in context**

- With “card always present,” the template no longer needs `show_limited_drop` to decide whether to render the card. If `show_limited_drop` is still used elsewhere (e.g. nav or other copy), keep it (e.g. from settings or “has any published limited drop”); if it was only for the card, it can be removed or repurposed. Prompt doesn’t require changing it — leave as-is unless you want to simplify.

---

## Disagree / Change

- None. The updated prompt is consistent and clearer than v1 (card always present, placeholder, persistence nuance).

---

## Remove

- Nothing to remove.

---

## Leave

- **Tests:** Not restated in v2; leave scope as before: transition logic, archive forces unpublished, reject publish when archived, storefront filters.
- **BO list/detail types:** Add `is_published`, `is_limited_drop`, `limited_drop_released_at`; PATCH payload adds `is_published`, `is_limited_drop` only.
- **Limited Drops template:** Real template (e.g. `store/limited.html`) with grid, pagination, sort dropdown; `limited` view replaces coming_soon stub.

---

## Agreed spec (ChatGPT follow-up)

Use these when implementing; do not introduce a new `img/` folder or omit tests.

**Placeholder path**

- Use existing convention: **`store/static/store/images/limited-drop-placeholder.jpg`** (or `.png`).

**Random selection**

- Use `from django.db.models.functions import Random` and `qs.order_by(Random()).first()` for the random limited drop on the homepage.

**Tests**

- v2 prompt did not restate test scope; **still implement** the previously agreed scope:
  - Release-date transition logic (unpublish keeps date; republish sets now; mark limited while published sets date; etc.)
  - Archiving forces `is_published=False`
  - Reject publish when product is archived (400 with `error: "archived"`)
  - Storefront filters (unpublished products never shown; Limited Drops page filter)

**Everything else**

- Leave as-is per the v2 prompt and sanity check above.
