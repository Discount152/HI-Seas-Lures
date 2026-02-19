# Limited Page — Plan & Roadmap

This document sanity-checks the Limited page concept (your spec + ChatGPT’s analysis), records agreements and decisions, and tracks implementation. **Implementation is complete** as of the updates below.

---

## Implementation status (complete)

| Phase | Item | Status |
|-------|------|--------|
| 1 | Limited-drops API with gallery | Done |
| 1 | `available_quantity` in limited-drops response | Done |
| 2 | Single-product image rotator (`ProductGalleryRotator`) | Done |
| 2 | Limited product card (`LimitedProductCard`) | Done |
| 3 | Layout (Nav, Hero, grid, data, pagination) | Done |
| 3 | Grid 5→4→3→2→1 breakpoints | Done |
| 3 | Empty state (title, subtext, Back to Shop) | Done |
| 3 | Hero copy (title + subtitle) | Done |
| 4 | Performance (Intersection Observer pause off-screen) | Done |
| 4 | Accessibility (keyboard, ARIA, live region) | Done |

**Decisions locked:**
- **Sort:** Keep “Newest \| Oldest” links as-is.
- **“Only X left” badge:** Show only when stock is below 101 (i.e. 1–100). No badge when stock ≥ 101 or when no stock data.
- **Cards:** Click-through only (image + title → PDP); no View/Add button on card.

---

## 1. Your spec (summary)

- **Layout:** Nav + logo near top, hero image behind, one main “Limited” content area.
- **Body:** Card/grid — “3 rows × 5 columns” of product cards; all products tagged as Limited (from Back Office `is_limited_drop`).
- **Cards:** Same build as “Top Sellers” row on home, but Limited cards have **rotating images** (product in different colorways). Click image or title → product default page. No color variations on PDP for Limited; each is a single unique product.
- **Low stock:** Show “low stock” when product stock &lt; 100.
- **Empty state:** If no Limited products, large centered text.
- **Hero:** Title + short description; clever yet impactful.

---

## 2. Clarifications (resolving conflicts)

### 2.1 “Top Sellers” row — which cards?

- **FeaturedProducts** (“Top sellers”) = **ProductHighlightCard**: one image, name, description, price, View + Add. No rotation.
- **HighlightsRow** “Best Sellers” = **HighlightCard** + **ProductImageRotator**: rotates between **different products** (one product per slide in a single card).

**Decision:** Use the **visual and interaction style** of the highlight cards (card + image area + title + price, link to PDP), but with **one product per card** and rotation **inside** each card (see 2.2). So: card layout similar to the highlight row; content = one product per card with rotating gallery images.

### 2.2 Rotating images — what rotates?

You said: “rotating images displaying the product in different colorways” and “no color variations for any Limited products … unique, individual products.”

**Decision (align with ChatGPT):**  
Rotate that **product’s gallery images** (multiple photos of the same product). Not color variants, not different products in one card. So:

- One product per card.
- Rotate through that product’s `images[]` (primary + gallery).
- Click image or title → `/products/[slug]`.

**Implementation note:** Today `ProductImageRotator` rotates between **products**. For Limited we need a **single-product gallery rotator** (one product, many image URLs). Backend must expose gallery for limited-drops (see 4.2).

### 2.3 Grid: fixed “3 × 5” vs flexible

**Decision (align with ChatGPT):**  
Do **not** hard-code “3 rows of 5.” Use a **5-column grid** that grows with the number of Limited products. If there are 27, show 27. Pagination stays as today (API already supports it).

### 2.4 Responsive columns

**Decision:**  
Match the suggested breakpoints so the grid doesn’t feel cramped:

- XL: 5 columns  
- LG: 4  
- MD: 3  
- SM: 2  
- XS: 1  

---

## 3. Sanity check — agreements

| Topic | Verdict |
|--------|--------|
| Single responsibility | **Agree.** Limited = drop showcase only. No filters, taxonomy, or sidebar. |
| Use `/api/limited-drops/` | **Agree.** Don’t filter from `/products`; use the dedicated endpoint. |
| Data source | **Agree.** Limited = Back Office `is_limited_drop` (and published, not archived), as today. |
| Empty state | **Agree.** Not plain “no products” only. Use a proper empty state: e.g. title “No Limited Drops Live”, subtext (e.g. newsletter / alerts), “Back to Shop” CTA. |
| Hero | **Agree.** Hero behind nav, title + short description; tone event-driven. Copy can be refined (e.g. “When they’re gone, they’re gone.” / “Small batches. No restocks.”). |
| Sort order | **Agree.** Default = newest first (release date descending). API already supports `sort=newest|oldest`. Optional: keep sort links for power users or remove for a simpler “curated” feel (product decision). |
| Performance | **Agree.** Eager-load first image only; lazy-load rest; consider pausing autoplay when card is out of view to reduce work. |
| Visual noise | **Agree.** Keep cards clean; avoid harsh shadows; consistent contrast. |

---

## 4. Add / change / leave

### 4.1 “Only X left” badge (stock below 101)

- **Original spec:** Show “low stock” when stock &lt; 100.
- **Implemented:** “Only X left” badge shows the actual `available_quantity` when stock is **below 101** (i.e. 1–100). No badge when stock ≥ 101 or when `available_quantity` is null. Backend exposes `available_quantity` from main `StockLevel` in limited-drops response.

### 4.2 Gallery for limited-drops API

- **Decision:** Limited-drops list must include **gallery** for each product so each card can rotate through multiple images.  
- **Backend:** In `api_limited_drops`, serialize each product with `include_gallery=True` (or add a dedicated flag for list-with-gallery).  
- **Frontend:** `Product` type already has optional `images?: ProductImage[]`; ensure limited-drops response populates it.

### 4.3 Rotator behavior (pause, controls)

- **Decision:** Pause on hover and on focus; optional dots/arrows (simpler is fine for a grid). No need to overdo motion.

### 4.4 Hero copy

- **Leave** to copy pass. Direction: punchy, event-driven (e.g. “Limited Drops” + “When they’re gone, they’re gone.” or similar). Can A/B test later.

### 4.5 Sort UI on Limited page

- **Leave** as product/design choice: keep “Newest | Oldest” links for clarity, or remove for a single curated order (newest first).

---

## 5. What we’re not doing

- No filters, no taxonomy, no sidebar on Limited.
- No color variants for Limited products on PDP; each Limited product is one SKU.
- No artificial cap on number of products (e.g. 15); grid grows with results + pagination.

---

## 6. Implementation roadmap (all phases complete)

### Phase 1 — Backend ✅

1. **Limited-drops with gallery** — `api_limited_drops` uses `_product_to_dict(..., include_gallery=True)`; `prefetch_related("gallery_images")`.
2. **Stock for storefront** — `_product_to_dict(..., include_stock=True)` adds `available_quantity` from main `StockLevel`; limited-drops uses `prefetch_related("stock_levels")`.

### Phase 2 — Frontend components ✅

3. **Single-product image rotator** — `ProductGalleryRotator.tsx`: one product, `images[]` or `image_url`, pause on hover/focus, first image eager / rest lazy, prev/next arrows.
4. **Limited product card** — `LimitedProductCard.tsx`: rotator in image area, title + price, “Only X left” when stock &lt; 101, “Out of stock” when inactive; click-through only (no View/Add).

### Phase 3 — Limited page ✅

5. **Layout** — Nav, `PageHeroBand` with Limited image/title/subtitle.
6. **Grid** — `grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5`; pagination when multiple pages.
7. **Data** — `fetchLimitedDrops`; sort newest/oldest via query; sort links kept in UI.
8. **Empty state** — “No Limited Drops Live”, newsletter subtext, “Back to Shop” → `/shop`.

### Phase 4 — Polish ✅

9. **Performance** — Intersection Observer pauses rotator when card is off-screen (rootMargin 50px).
10. **Accessibility** — Rotator: Arrow Left/Right, `aria-roledescription="carousel"`, `aria-label` with product name, sr-only live region “Image X of Y”, button labels.
11. **Copy** — Hero title “Limited Drops”; subtitle “Exclusive small batch colors. Once they're gone, they're gone.”

---

## 7. Resolved product/design choices

- **Sort links:** Keep “Newest \| Oldest” on the Limited page. *(Decided.)*
- **Hero copy:** Title “Limited Drops”; subtitle “Exclusive small batch colors. Once they're gone, they're gone.” *(Finalized.)*
- **“Only X left” threshold:** Show badge only when stock is below 101. *(Decided.)*
- **Card actions:** Click-through only (image + title link to PDP); no View or Add button on card. *(Decided.)*

---

## 8. References

- Shop/catalog + tags handoff: `docs/sprints/shop-and-product-tags-handoff.txt`
- Implementation summary: `docs/sprints/shop-and-product-tags-implementation-summary.md`
- Limited page: `storefront/src/app/limited/page.tsx`
- Limited card + rotator: `storefront/src/components/LimitedProductCard.tsx`, `storefront/src/components/ProductGalleryRotator.tsx`
- API: `store/api_views.py` (`api_limited_drops`, `_product_to_dict` with `include_gallery`, `include_stock`), `storefront/src/lib/api.ts` (`fetchLimitedDrops`)
- Home highlight cards: `storefront/src/features/home/HighlightsRow.tsx`, `ProductImageRotator.tsx`
- Product card (shop): `storefront/src/components/ProductCard.tsx`
- Featured “Top sellers”: `storefront/src/features/home/FeaturedProducts.tsx`
