# Limited Drops + Image Fixes Prompt — Sanity Check

**Do not implement yet.** Agree / disagree / add / remove / change / leave only.

---

## Agree

- **Constraints:** No layout/aesthetic change beyond the described class/markup updates; auth and CSRF unchanged; keep `store:limited` route. **Agree.**
- **1) Product fields + release date (Option B):** Add is_published, is_limited_drop, limited_drop_released_at; schema + data migration (is_published=True for existing); Product.save() with is_archived→is_published=False and old_live/new_live transition setting limited_drop_released_at. **Agree.** (Already implemented; prompt is the consolidated spec.)
- **2) Storefront behavior:** All listings is_archived=False and is_published=True; product detail 404 if archived or unpublished; Limited Drops query and homepage random limited_drop_product. **Agree.**
- **3) Limited Drops sort + dropdown:** sort param newest/oldest, F(…).desc(nulls_last=True)/.asc(nulls_last=True), dropdown IDs and links, setupDropdown in base, pagination preserves sort. **Agree.**
- **4) Primary image rule:** Product.image → gallery is_primary → first by sort_order; expose as primary_image_url or in context. **Agree.**
- **5) Homepage card:** Card always present; if product: full-width image (no crop), clickable→detail, **product name centered under image** (between image and button); if no product: placeholder, no link; "View limited" always→limited page; placeholder path store/static/store/images/limited-drop-placeholder.png. **Agree.**
- **6) Image fix:** Remove h-16 and flex centering from wrapper; wrapper w-full overflow-hidden; img block w-full h-auto object-contain. **Agree.**
- **7B and 7C:** Exact replacements for placeholder block and Shop Bundles block. **Agree.**
- **8) BO API:** PATCH allow is_published, is_limited_drop; not limited_drop_released_at or is_archived; archive sets both is_archived and is_published=False; reject publish when archived with 400; full save when touching is_published/is_limited_drop. **Agree.**
- **9) BO UI:** Row toggles (Published, Limited Drop), PATCH on click, spinner replacement, optimistic + rollback, open panel on 400 error "archived"; ProductCrudPanel toggles and create defaults False/False. **Agree.**
- **Acceptance criteria:** Aligned with the above. **Agree.**

---

## Add

**7A — Keep fallback when primary_image_url is empty**

- The replacement in 7A uses a single `<img src="{{ limited_drop_product.primary_image_url }}" … />`. The model’s `primary_image_url` can return `""` when the product has no `image` and no gallery images.
- The prompt note says: “assume live products always have primary_image_url as agreed. If not, keep the existing banner fallback”.
- **Add:** When applying 7A, keep the fallback so the template is robust: if `limited_drop_product.primary_image_url` is truthy, use it; else use `{% static 'store/images/banner-image.png' %}` for `src`. So the replacement block should either:
  - Use `{% if limited_drop_product.primary_image_url %}<img src="{{ limited_drop_product.primary_image_url }}" … />{% else %}<img src="{% static 'store/images/banner-image.png' %}" alt="{{ limited_drop_product.name }}" class="…" />{% endif %}`, or
  - Use a single img with `src="{{ limited_drop_product.primary_image_url|default:… }}"` if the template language supports a default for the whole URL (Django’s `default` can apply to empty string).
- Minimal change: use the same wrapper/link/name structure as in the prompt, but for the `<img>` keep the existing `{% if limited_drop_product.primary_image_url %} ... {% else %} ... {% endif %}` with the new classes (`block w-full h-auto object-contain opacity-80`) on both branches.

---

## Disagree / Change

- None. The consolidated prompt matches the implemented behavior and adds the image fixes and product-name display.

---

## Remove

- Nothing to remove.

---

## Leave

- All other wording and requirements as in the prompt.
- After applying 7A, the “LIVE NOW” line and the “SHOP LIMITED DROP” button stay as they are; only the image block and the new product-name block are inserted between them.
