# Product Page (PDP) Roadmap & Implementation Plan

**Goal:** Plan improvements and implementation order for the storefront **Product Detail Page** (`/products/[slug]`). Planning and roadmap only—no code in this phase.

**Scope:** Storefront app, product detail page and any shared product UI (e.g. ProductCard, API usage). Backend changes only where explicitly called out.

**Relationship to other docs:** Layout is already aligned with [Layout Unity Roadmap](./layout-unity-roadmap.md) (PageHeroBand, Container, Breadcrumbs). This doc focuses on **product-specific** content, UX, and features.

---

## 1. Current State Summary

### What exists today

- **Route:** `/products/[slug]` (Next.js App Router).
- **Layout:** `min-h-screen surface-wash`, `PageHeroBand` (title = product name, subtitle = category), `Container`, `Breadcrumbs` (Home → Category/Shop → Product name).
- **Content:**
  - **Left column:** Main image (aspect-square), thumbnail strip when multiple images.
  - **Right column:** Name (h2), price, stock status, quantity stepper, Add to Cart, description, weight, “Shipping: Calculated at checkout.”
  - **Below:** “Related Products” grid (ProductCard x N).
- **Data:** `fetchProduct(slug)` returns product with `images[]`, `category`, `related[]`. **Variants are not** included in the detail API response today (they are used in builder results only).
- **States:** Loading spinner, “Product not found” with link back to shop.

### Gaps and open questions

| Area | Current | Open question |
|------|--------|----------------|
| **Variants / color** | Not shown on PDP; API has `ProductVariant` (color_name, color_hex, image_url) but detail endpoint doesn’t return them | Do we want color/variant selection on PDP? If yes, backend must include variants in product detail. |
| **Hero image** | Generic `SHOP_HERO_IMAGE` for all products | Use product primary/first image for hero (per-product feel) or keep generic for consistency? |
| **SEO** | Not audited in this doc | Title/meta/description/OG per product; structured data (Product schema)? |
| **Mobile** | Grid collapses to single column | Sticky add-to-cart bar on scroll? Thumbnail UX on small screens? |
| **Content depth** | Single description + weight | Tabs (Description / Specs / Shipping)? Long-form content? |
| **Trust / conversion** | Stock badge only | Reviews, delivery estimate, “In stock” copy, badges? |
| **Media** | Static image + thumbnails | Zoom/lightbox, video placeholder? |

---

## 2. Proposed Roadmap (prioritized for discussion)

### Phase 1 — Foundation (align with layout, data, and core UX)

1. **Confirm layout alignment**  
   PDP already uses PageHeroBand, Container, Breadcrumbs. Quick check that it matches the standard in layout-unity (hero heights, spacing, card tokens if we add a card around the main block).

2. **Product detail API: variants (optional)**  
   If we decide PDP should show color/variant selection:
   - Backend: add `include_variants=True` (or always include) in `api_product_detail` response.
   - Frontend: add variant type to `Product` in `api.ts` (already exists for builder), and add variant selector UI on PDP.

3. **Hero image strategy**  
   Decide: generic hero image vs product-specific (e.g. product’s primary or first gallery image). Document in layout-unity or here so all product-entry points (shop, category, search) link to a PDP that behaves consistently.

4. **Loading and error UX**  
   Keep loading and “not found” states; consider skeleton loaders or minimal layout shell so CLS is minimal and back-to-shop is obvious.

### Phase 2 — Content and clarity

5. **Description and specs**  
   If we have more than one blob (e.g. short description + specs + shipping info), consider:
   - Tabs (Description | Specs | Shipping), or
   - Single scroll with clear headings.  
   Avoid “content creep” without a simple structure.

6. **Breadcrumbs and navigation**  
   Already present. Optional: ensure category link matches where the user came from (e.g. Shop vs Category) if we ever have different entry points; for now “Category or Shop” is fine.

7. **Related products**  
   Keep “Related Products”; optionally rename (e.g. “You may also like”) and cap count (e.g. 4 or 8) for layout consistency. Backend already returns up to 8.

### Phase 3 — Conversion and trust

8. **Stock and delivery copy**  
   Refine “In stock” / “Out of stock” and “Calculated at checkout” (e.g. “Free shipping over $X” if we have that data in cart). Align with cart/checkout messaging.

9. **Sticky add-to-cart (mobile)**  
   Consider a sticky bar on scroll (product name + price + Add to Cart) so key actions stay visible without scrolling back up. Decide breakpoint and whether it replaces or supplements the main block.

10. **Reviews / ratings (deferred)**  
    Call out as future work unless we have a clear source (e.g. backend or third party) and design.

### Phase 4 — Polish and SEO

11. **Metadata and SEO**  
    Per-product `<title>`, `<meta name="description">`, Open Graph, and optional Product structured data. Likely in layout or `generateMetadata` for the route.

12. **Image and media**  
    Alt text from product/images; optional zoom or lightbox; placeholder for video if we add it later.

13. **Accessibility**  
    Keyboard and screen reader: quantity controls, Add to Cart, variant selection (if any), focus order, and labels.

---

## 3. Decisions to Make Before Implementation

- **Variants on PDP:** Yes or no. If yes, backend detail API + variant selector UI; if no, document that color choice stays on listing/builder only.
- **Hero image:** Generic vs product image; document and keep consistent.
- **Sticky bar:** Yes/no and breakpoint (e.g. only below `md`).
- **Content structure:** Single description vs tabs/sections; keep simple for v1.
- **SEO scope:** Title + description + OG as minimum; structured data as enhancement.

---

## 4. Out of Scope (for this roadmap)

- **Homepage:** Unchanged (per layout-unity).
- **Product list page (`/products`):** Only insofar as it links to PDP and shares ProductCard; no full PLP redesign here.
- **Cart/checkout flows:** Messaging (e.g. free shipping) can be aligned in copy only; no flow changes.
- **Color library page:** Out of scope (per layout-unity); color choice inline on listings/PDP if we add variants.

---

## 5. Summary

- **Must-have for PDP:** Keep current layout alignment, loading/error states, and clear Add to Cart path; decide variant and hero strategy.
- **Recommended:** Clear description/specs structure, related products cap/label, and SEO metadata.
- **Optional / later:** Sticky add-to-cart, image zoom/lightbox, reviews, structured data.
- **Next step:** Resolve “Decisions to make” (§3), then implement in Phase 1 → 2 → 3 → 4 order (or adjust order by business priority).
