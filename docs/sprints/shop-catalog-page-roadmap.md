# Shop / Catalog Page Roadmap (Single Source of Truth)

**Goal:** Define the single source of truth for “browse products” and what the main shop/catalog page contains. Planning only—no implementation in this phase.

**Scope:** Storefront: main catalog entry point, layout, shape cards, featured baits row, sidebar filters. Backend only where explicitly noted.

**Relationship:** [Layout Unity Roadmap](./layout-unity-roadmap.md) defines hero + Container + footer. [Product Page (PDP) Roadmap](./product-page-roadmap.md) covers the individual product detail page. This doc covers the **list/landing** page where users browse shapes and products.

---

## 1. Single Source of Truth: /shop vs /products

### Current state

| Route | Content | Linked from |
|-------|--------|-------------|
| **`/shop`** | PageHeroBand “All Baits” + ShopPLP (shape cards → product grid, optional `?shape=`). Sub-routes: `/shop/new`, `/shop/best-sellers`. | Nav “All Baits”, Hero “Shop Lures”, Footer “All Lures”, FeaturedProducts “View full catalog”, cart page “Continue shopping”, profile. |
| **`/products`** | PageHeroBand “All Products” + simple grid of all products (no shape cards, no sidebar). | **CartDrawer only** (“Start Shopping” when cart is empty). |

**Recommendation:** Make **`/shop`** the sole catalog page. Remove **`/products`** as a route (or redirect `/products` → `/shop` for any old links). Update CartDrawer “Start Shopping” to point to `/shop`.

**CTAs that must link to this single page (all currently point to /shop except CartDrawer):**

- “All baits” (Shop dropdown in nav) → `/shop`
- “Start shopping” (empty cart) → `/shop` *(currently `/products` — fix)*
- “Shop Lures” (hero CTA) → `/shop`
- “View full catalog” (home page) → `/shop`
- “All Lures” (homepage footer) → `/shop`

---

## 2. Main Shop Page Layout (align with layout-unity)

- **Nav bar and logo** at top (unchanged; same as Builder and all content pages).
- **Hero card** with image. Same structure as layout-unity (full-width background, gradient overlay, fixed height band, title/subtitle in Container). *Relevant hero image to be provided later.*
- **Main content** in `Container` with standard vertical spacing (`mt-8 md:mt-12`, `pb-12`).
- **Footer** at bottom (global Footer; no change).

No further layout changes needed for consistency; the shop page already follows the pattern. **Decision:** Keep hero height as-is (no smaller hero for shop). Hero image asset to be provided; any card/spacing tweaks to match design tokens.

---

## 3. Page Content Structure (order and blocks)

Proposed order below the hero:

1. **Shape cards** — Primary discovery. Grid of cards (one per shape); each links to the page that shows all products for that shape.
2. **Featured baits row** — 6 product cards (see §4).
3. **Sidebar + product listing** — Sidebar for filters (water type, species, depth/current); main area = product grid (see §5).

*Order is for discussion:* e.g. featured row could sit above shape cards, or shape cards could sit beside the sidebar. This doc assumes: shapes first (browse by type), then featured (promo), then filterable grid (full catalog).

---

## 4. Shape Cards

- **Current:** ShopPLP already shows 6 shape cards in a grid (2–3–6 columns). Each card links to `/shop?shape=<slug>` and shows shape name + tagline. When a shape is selected, the product grid below is filtered by that shape.
- **Recommendation:** Keep this. “Preferably in the currently used card format” — already in place. No change except ensuring it remains the primary block and uses the agreed card tokens (rounded, border, shadow) from layout-unity.
- **Source of truth for shapes:** Backend `store/shapes.py` (SHAPES). Frontend currently duplicates SHAPES in `ShopPLP.tsx`. Consider fetching shapes from API (e.g. store config or homepage API) so there is a single source; optional for v1.

---

## 5. Featured Baits Row

- **Requirement:** One row of **6 product cards**. Randomized mix from **new arrivals** and **best sellers**. If there are no best sellers, use **3 new arrivals + 3 random** products. Cards do **not** have rotating images (static product image per card).
- **Current:** The main shop page does **not** have a featured row. Home page has “Featured products” (top 3 from API) and separate “New” / “Best sellers” highlights. So this is **new** on the shop page.
- **Implementation notes:**
  - **Data:** Combine `fetchNewArrivals()` and `fetchBestSellers()` (or a new small “featured” endpoint that returns 6 with the same logic). Client can merge and shuffle; or backend can expose e.g. `GET /api/featured/?n=6` with the fallback rule.
  - **UI:** Reuse `ProductCard` (no rotation). Place in a single row (e.g. horizontal scroll on mobile, 6-column grid on desktop) with a heading (e.g. “Featured baits”).
- **Placement:** Per §3, suggested below shape cards, above the sidebar + product grid.

---

## 6. Sidebar (Salt Water, Fresh Water, Species, Depth/Current)

- **Requirement:** Easy-to-navigate sidebar with:
  - **Water type:** Salt Water, Fresh Water.
  - **Target species:** Each tagged species (e.g. Perch, Pike, Zander).
  - **Environments:** Each tagged depth/current (e.g. shallow, deep, current).

- **Current:** The shop page has **no sidebar**. Filters today are: (1) shape (cards + `?shape=`), (2) preset routes (`/shop/new`, `/shop/best-sellers`). The **products API** supports `shape`, `category` (keyword-based: grubs, silverfish, bloodworms), `q`, `sort`. It does **not** support filtering by **ProductTag** (water_type, species, depth_current).

- **Backend:** ProductTag model has categories: `water_type`, `species`, `depth_current`, `color`. Builder results use tags (species, depth_current, water_type) via a different endpoint. To support the sidebar on the main catalog:
  1. **List tags:** API to return tags grouped by category (e.g. `GET /api/tags/` or part of store config) so the sidebar can render “Salt Water”, “Fresh Water”, and each species and depth/current tag.
  2. **Filter products:** Extend `api_products` to accept tag-based params (e.g. `water_type=salt`, `species=perch,pike`, `depth_current=shallow`) and filter products that have those tags (AND or OR to be decided).

- **Frontend:** Add a sidebar component. Options: (A) stacked list (Water type → Species → Depth/Current), (B) grouped with headings, (C) accordions. “We can discuss and decide on how these options are laid out in the sidebar, or another way if better recommended.”

- **URL:** Sidebar selections should be reflected in the URL (e.g. `/shop?water_type=salt&species=perch`) so links are shareable and back/forward work. Combine with existing `?shape=` and pagination.

---

## 7. What Gets Removed or Redirected

- **`/products` (list page):** Remove or 301 redirect to `/shop`. Any direct link to `/products` (e.g. bookmarks) should land on `/shop`.
- **CartDrawer:** Change “Start Shopping” from `href="/products"` to `href="/shop"`.

---

## 8. Decisions to Confirm

| Topic | Options / note |
|-------|------------------|
| **Single URL** | Confirm: `/shop` is the sole catalog page; `/products` removed or redirected. |
| **Content order** | Shape cards → Featured row → Sidebar + grid (or swap featured/shape order?). |
| **Featured baits** | 6 cards; merge new + best sellers + random fallback; no rotating images. Agree? |
| **Sidebar layout** | Stacked list vs grouped sections vs accordions; and whether “color” tags appear (layout-unity says color choice inline; sidebar could stay water/species/depth only). |
| **Sidebar filter logic** | AND (product must match all selected tags) vs OR within a group. Builder uses AND; same likely for shop. |
| **Shapes from API** | Keep frontend SHAPES copy for now, or add API so shapes come from backend only. |

---

## 9. Summary

- **Single source of truth:** `/shop`. Remove or redirect `/products`; fix CartDrawer to `/shop`.
- **Layout:** Already aligned with layout-unity (nav, hero, Container, footer). Hero image to be provided; otherwise fine-tune as needed.
- **Shape cards:** Keep; already link to `/shop?shape= slug`; keep current card format.
- **Featured baits:** Add a row of 6 product cards (new + best sellers, randomized; fallback 3 new + 3 random); no rotating images.
- **Sidebar:** Add sidebar with Salt/Fresh, species, depth/current; requires backend tag list + product filter by tags; URL reflects selections.
- **Next steps:** Confirm decisions in §8, then implement in order: (1) single source of truth + CartDrawer, (2) featured row, (3) sidebar + API, (4) any order/layout tweaks.

---

## 10. Comparison: Alternative Take (ChatGPT) & Synthesis

A second pass on the same requirements suggested a more conversion-focused, “catalog-first” PLP. Below: point-by-point comparison and a recommended synthesis. **No implementation yet.**

### 10.1 Single source of truth & CTAs

| ChatGPT | My conclusion | Verdict |
|--------|----------------|--------|
| Keep `/shop`, remove `/products` list; `/products/[slug]` = PDP only. All CTAs → `/shop`. | Same. | **Agree.** No change. |

### 10.2 Hero on shop page

| ChatGPT | My conclusion | Verdict |
|--------|----------------|--------|
| Hero is fine but **smaller**, utility-driven, not cinematic. Title “All Baits”, subline e.g. “Browse by shape, species, or environment.” Background subtle, ~30% height. Catalog should start quickly. | Follow layout-unity (same hero band as other content pages). Hero image TBD. | **Adjust.** Intent is right: shop is functional, not emotional. We can either (a) keep current content-page hero height for consistency, or (b) give shop a **shorter** hero (e.g. reduced height) as the one exception so the grid appears sooner. Document the choice. |

### 10.3 Shape cards: placement

| ChatGPT | My conclusion | Verdict |
|--------|----------------|--------|
| Shape cards should **not** sit above the product grid as main content. Put them in: horizontal scroll row, or **filter pills in sidebar**, or collapsible “Browse by Shape”. Goal: show products immediately; too much above grid hurts conversion. | Keep shape cards as a primary block (grid of 6, link to `/shop?shape=slug`). | **Adjust.** Two valid approaches: (1) **Your original:** shapes as discovery cards (prominent “browse by type”). (2) **ChatGPT:** products first; shapes as filters (sidebar or compact row). Recommendation: **Move shapes into the sidebar** as “Shape” (Curly Tail, Bloodworm, etc.). That gives one filter surface, no duplicate concepts, and products visible immediately. If you prefer to keep a visible “browse by shape” moment, use a **compact horizontal row** (not a full grid) above the grid so the catalog still starts quickly. |

### 10.4 Featured baits row

| ChatGPT | My conclusion | Verdict |
|--------|----------------|--------|
| **Remove** featured row. It creates hierarchy conflict, duplicates products in the grid, adds complexity. Instead: **default sort** = best sellers (14d) then newest; or add **sort toggle** (Best Selling | Newest | Price | A–Z). | Add a row of 6 product cards (new + best sellers, randomized; fallback 3 new + 3 random). | **Adjust — recommend remove.** For a canonical PLP, a single grid + sort/filter is simpler and avoids “is this row different from the rest?” confusion. Recommendation: **No dedicated featured row on `/shop`.** Use a **default sort** (e.g. best sellers then newest) and a **sort dropdown** so “featured” feeling comes from sort, not a separate block. Keep “featured” and “random” for **homepage** only. |

### 10.5 Randomized / fallback logic

| ChatGPT | My conclusion | Verdict |
|--------|----------------|--------|
| **Remove** “3 new + 3 random” and any random logic on the PLP. PLP should be deterministic, filter-driven, sortable. Random belongs on homepage / marketing. | Included as your specified fallback for the featured row. | **Agree (with removing featured row).** If we drop the featured row, random goes away. If we ever add a minimal “picks” row later, keep it **deterministic** (e.g. “6 from best sellers + new” with fixed order) for QA and analytics. |

### 10.6 Sidebar structure

| ChatGPT | My conclusion | Verdict |
|--------|----------------|--------|
| Sidebar: **Water Type** (Fresh/Salt), **Species**, **Shape**, **Environment**. Desktop: left sidebar; mobile: slide-out filter drawer. Filters stack; URL with query params (e.g. `?water=freshwater&species=perch&depth=mid`). | Sidebar: water type, species, depth/current. Backend: tag list API + extend products API to filter by tags. URL reflects filters. | **Agree.** Add **Shape** to the sidebar (so shape is a filter, not only a separate card grid). Desktop left sidebar, mobile slide-out is standard. We already said URL should reflect filters; param names (`water` vs `water_type`, etc.) can be decided at implementation. |

### 10.7 What to add (from my side)

- **Redirect:** Implement `/products` → `/shop` (301 or client redirect) so bookmarks and old links still work.
- **CartDrawer:** Explicitly change “Start Shopping” from `/products` to `/shop` (ChatGPT said remove `/products` but didn’t call out this component).
- **Backend:** Products API does **not** today filter by ProductTag. We need (1) an API to list tags by category for the sidebar, (2) `api_products` extended to accept tag-based query params. ChatGPT didn’t spell this out; it’s required for the sidebar to work.

### 10.8 What to remove (synthesis)

- **Featured baits row** on `/shop` (recommended).
- **Randomized** logic on the main PLP (recommended).
- **Large shape card grid** as the main content above the grid — replace with shapes in sidebar (or compact horizontal row if you want a visible “browse by shape” strip).

### 10.9 Recommended final architecture (synthesis)

| Layer | Recommendation |
|-------|-----------------|
| **URL** | `/shop` only for catalog. `/products` list removed; redirect `/products` → `/shop`. `/products/[slug]` = PDP. |
| **CTAs** | All “All Baits”, “Start Shopping”, “Shop Lures”, “View full catalog”, “All Lures” → `/shop`. Fix CartDrawer. |
| **Hero** | Keep hero; consider **shorter** height for shop so catalog starts quickly. Title “All Baits”; subline e.g. “Browse by shape, species, or environment.” Image TBD. |
| **Below hero** | Filter/sort row: sort dropdown (Best Selling \| Newest \| Price \| A–Z), result count, filter button (mobile). |
| **Main layout** | Desktop: **sidebar (left)** + **product grid**. Mobile: filter button → slide-out drawer; grid full width. |
| **Sidebar** | Water Type (Fresh/Salt), Species, **Shape**, Environment. Tags from backend; URL query params; filters stack (AND). |
| **Product grid** | Default sort: best sellers (14d) then newest. No separate “featured” row. 3–4 cols desktop, 2 tablet, 1 mobile. |
| **Featured / random** | Not on `/shop`. Use homepage (and /shop/new, /shop/best-sellers) for curated/random. |

---

## 11. Decisions to Confirm (updated after comparison)

| Topic | Options / note |
|-------|------------------|
| **Single URL** | `/shop` = catalog; remove or redirect `/products`; CartDrawer → `/shop`. |
| **Hero height** | Same as other content pages vs **shorter** for shop (catalog starts quickly). |
| **Shape placement** | **Option A:** Shapes in sidebar only (no shape cards). **Option B:** Compact horizontal “browse by shape” row + shapes in sidebar. **Option C:** Keep current shape card grid (your original). |
| **Featured row** | **Recommended:** None; use default sort + sort dropdown. **Alternative:** Keep a small “Featured” row (deterministic, no random) if you want a promo block. |
| **Random logic** | Not on PLP; deterministic only. |
| **Sidebar** | Water type, Species, Shape, Environment; desktop left, mobile slide-out; URL params. |
| **Default sort** | Best sellers (14d) then newest (and/or sort dropdown). |
| **Backend** | Tag list API + extend products API to filter by tags; redirect /products → /shop. |
