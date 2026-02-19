# Shop / Catalog & Product Tags — Full Implementation Summary

This document is the single source of truth for everything implemented in this thread: decisions, every file changed or added, exact code where relevant, API contracts, and how to verify. No ambiguity.

---

## Part 1: Context and Decisions

### 1.1 What We Set Out To Do

- **Single source of truth** for the product listing: one canonical “catalog” page; remove duplication between `/products` and `/shop`.
- **Shop page layout**: Nav + hero (unchanged height) + main content + footer. Hero stays as-is (no smaller hero).
- **Content on main shop page**: Sidebar filters (Water Type, Species, Shape, Environment); product grid with sort; **no** separate “featured baits” row; **no** random logic on the PLP. Shapes moved **into the sidebar** (no big shape card grid above the grid). Default sort: **Best Selling** (best_sellers_14d) then newest.
- **Product tags**: Manageable by staff from the **Next.js backoffice** (not only Django admin). Staff without Django admin access can still create/edit/delete ProductTags for shop filters. Permissions: `view_product_tags` and `manage_product_tags`, assigned to Store Manager and Marketing Editor.

### 1.2 Decisions Locked In

| Topic | Decision |
|-------|----------|
| Catalog URL | **`/shop`** is the sole catalog (product list) page. |
| `/products` (list) | **Redirect** to `/shop` (do not delete the route; redirect so bookmarks/old links work). |
| PDP | **`/products/[slug]`** remains the product detail page; no change. |
| “Start Shopping” (empty cart) | Link changed from `/products` to **`/shop`**. |
| Hero on shop | **Keep as-is** (no smaller hero). |
| Shape cards | **Removed** from main content block; shapes appear **only in the sidebar** as “Shape” filter. |
| Featured baits row | **Not implemented**; single grid + sort instead. |
| Random logic on PLP | **Not used**; sort and filters are deterministic. |
| Sidebar | **Water Type**, **Shape**, **Species**, **Environment**; URL reflects all filters; AND logic for tags. |
| Default sort (main shop) | **best_sellers_14d** (Best Selling). |
| ProductTag management | **Backoffice** (Next.js) for staff with `view_product_tags` / `manage_product_tags`; Django admin only for superusers. |

---

## Part 2: Storefront (Next.js) — Catalog and Shop

### 2.1 Redirect: `/products` → `/shop`

**File:** `storefront/src/app/products/page.tsx`

**Purpose:** The product **list** is no longer a separate page; `/shop` is the single catalog. This page now only redirects so bookmarks and old links to `/products` still work. The product **detail** page remains at `storefront/src/app/products/[slug]/page.tsx` (unchanged).

**Code (full file):**

```tsx
import { redirect } from "next/navigation";

/**
 * Product list is no longer a separate page; /shop is the single catalog.
 * Redirect so bookmarks and old links still work.
 */
export default function ProductListRedirect() {
  redirect("/shop");
}
```

**Note:** This is a **server component** (no `"use client"`). Any GET to `/products` (no slug) triggers an immediate redirect to `/shop`.

---

### 2.2 CartDrawer: “Start Shopping” → `/shop`

**File:** `storefront/src/components/CartDrawer.tsx`

**Change:** The “Start Shopping” link when the cart is empty was `href="/products"`. It is now `href="/shop"`.

**Exact replacement:**

- **Before:** `href="/products"`
- **After:** `href="/shop"`

The surrounding code (empty state message, button styling, `closeDrawer`, etc.) is unchanged.

---

### 2.3 Storefront API Client: Tags

**File:** `storefront/src/lib/api.ts`

**Additions:**

1. **Type:** `TagsByCategory = Record<string, { slug: string; name: string }[]>`  
   - Keys are category slugs (e.g. `water_type`, `species`, `depth_current`). Values are arrays of `{ slug, name }`.

2. **Function:** `fetchTags()`  
   - Calls `GET /api/tags/` (store API, not backoffice).  
   - Returns `Promise<{ tags: TagsByCategory }>` (via existing `get<>` helper).

**Code added (after Categories, before Search):**

```ts
// Tags (shop sidebar filters)
export type TagsByCategory = Record<string, { slug: string; name: string }[]>;

export const fetchTags = () =>
  get<{ tags: TagsByCategory }>("/api/tags/");
```

**Note:** `fetchProducts` already accepted a `Record<string, string>`; we use it with `shape`, `water_type`, `species`, `depth_current`, `sort`, `page`. No change to `fetchProducts` signature.

---

### 2.4 Shop Sidebar Component

**File:** `storefront/src/features/shop/ShopSidebar.tsx` (new file)

**Purpose:** Renders the left-hand filters for the main shop page: Water Type, Shape, Species, Environment. Each option is a link that updates the URL (and thus the product grid). Sections are always visible; if the API returns no options for a category, the section shows “No options yet”.

**Props:**

- `tags: TagsByCategory | null` — from `fetchTags()` (store `/api/tags/`).
- `filterParams: FilterParams` — current `shape`, `water_type`, `species[]`, `depth_current[]`.
- `onClose?: () => void` — optional; used by mobile drawer to close on link click.

**Exports:** `buildFilterUrl`, `FilterParams` (for ShopPLP).

**Key behavior:**

- **Water Type / Shape:** Single-select. Clicking a link sets that param (or clears it if same value). URL built via `buildFilterUrl`.
- **Species / Environment (depth_current):** Multi-select. Click toggles slug in the array; URL uses comma-separated values (e.g. `species=perch,pike`).
- **Shape** list is hardcoded (same six shapes as before): `curly_tail_grub`, `bloodworm`, `silverfish`, `shrimp`, `paddletail`, `crab`.
- “Clear all filters” links to `/shop`.

**Structure:** Four sections (Water Type, Shape, Species, Environment), each with heading and list or “No options yet”. No other logic.

---

### 2.5 Shop PLP Refactor

**File:** `storefront/src/features/shop/ShopPLP.tsx`

**Purpose:** Main shop product listing: sidebar (when preset is `default`) + sort row + product grid + pagination. No shape card grid; no featured row; default sort Best Selling.

**Presets:** `default` | `new_arrivals` | `best_sellers_14d`. Only `default` shows the sidebar and sort dropdown; `/shop/new` and `/shop/best-sellers` show only the grid (and preset badge + Clear link).

**URL → state:**

- `parseFilterParams(searchParams)`: reads `shape`, `water_type`, `species` (comma-split), `depth_current` (comma-split), `sort` (default `"best_sellers_14d"`), `page` (default 1).
- All product fetches use `buildParams(preset, filter)` which passes `shape`, `water_type`, `species` (joined), `depth_current` (joined), `sort`, `page` to `fetchProducts`.

**Data:**

- Products: `fetchProducts(buildParams(preset, filter))`.
- Tags (sidebar): `fetchTags()` when `preset === "default"`; result stored in state and passed to `ShopSidebar`.

**Layout:**

- **Desktop (default preset):** Left sidebar (width 14rem / `w-56`), then main column (sort row + grid + pagination). Sidebar is `ShopSidebar` with `tags` and `filterParams`.
- **Mobile (default preset):** Sidebar hidden; floating “Filters” button (bottom-left) opens a slide-out drawer with the same `ShopSidebar`. Drawer has overlay and close button. Main content has `pb-20` on mobile so the button doesn’t cover content.
- **Non-default preset:** No sidebar; no sort dropdown; only preset badge, “Clear” link, and grid.

**Sort dropdown (default preset only):**

- Options: Best Selling, Newest, Price (low to high), Price (high to low), A–Z.
- Values: `best_sellers_14d`, `new_arrivals`, `price_asc`, `price_desc`, `name`.
- On change: navigate to `buildPageHref(preset, { ...filter, sort: value, page: 1 })` (same URL pattern as filters).

**Pagination:** Previous/Next links use `buildPageHref(preset, { ...filter, page })` so all filters and sort are preserved.

**Removed:** The entire block that rendered the six shape cards above the grid (the big grid of shape cards linking to `/shop?shape=...`). Shape is now only in the sidebar.

---

### 2.6 Shop Page and Sub-routes

**Files:**

- `storefront/src/app/shop/page.tsx` — unchanged: hero “All Baits”, then `Container` with `ShopPLP preset="default"`.
- `storefront/src/app/shop/new/page.tsx` — unchanged: hero “New Arrivals”, then `ShopPLP preset="new_arrivals"`.
- `storefront/src/app/shop/best-sellers/page.tsx` — **one change:** import for hero image was `../../constants`; corrected to `../constants` so `SHOP_HERO_IMAGE` resolves.

**No other changes** to shop route structure or hero content.

---

## Part 3: Store API (Django) — Tags and Product Filters

**App:** `store` (storefront API). Base URL for these endpoints: `/api/` (see `config/urls.py`).

### 3.1 Tags List Endpoint (Store)

**File:** `store/api_views.py`

**New view:** `api_tags(request)`  
**URL:** `GET /api/tags/`  
**Registered in:** `store/api_urls.py` as `path("tags/", api_views.api_tags, name="tags")`.

**Behavior:**

- Queries `ProductTag` with `category__in=[water_type, species, depth_current]` (color excluded for storefront sidebar).
- Orders by `category`, then `name`.
- Builds a dict `grouped` with **all three keys** always present: `water_type`, `species`, `depth_current`. Each value is a list of `{"slug": t.slug, "name": t.name}`. This allows the storefront to show section headings even when a category has no tags.

**Response shape:** `{"tags": {"water_type": [...], "species": [...], "depth_current": [...]}}`

**Code location:** New section “Tags (for shop sidebar filters)” after `api_category_detail`, before “Search”.

---

### 3.2 Product List: Tag Filters (Store)

**File:** `store/api_views.py`

**Modified view:** `api_products(request)` (existing).

**New query parameters (all optional):**

- `water_type` — single slug (e.g. `freshwater`).
- `species` — comma-separated slugs (e.g. `perch,pike`).
- `depth_current` — comma-separated slugs (e.g. `shallow,deep`).

**Logic:**

- Collect all requested tag slugs from the three params (no 400 on invalid slug; invalid slugs are ignored by only applying the filter when `tag_slugs_requested <= tag_slugs_found`).
- Resolve slugs to `ProductTag` objects. If the set of requested slugs is a subset of found slugs, filter products that have **all** of those tags (AND):  
  `qs.filter(tags__in=tags).annotate(matching_tag_count=Count("tags", filter=Q(tags__in=tags))).filter(matching_tag_count=len(required_tag_slugs)).distinct()`.
- Existing filters (shape, category, q, sort) and pagination are unchanged. Tag filter is applied **after** shape/category/search and **before** sort.

**Existing params still supported:** `shape`, `category`, `q`, `sort`, `page`. Sort values include `best_sellers_14d`, `new_arrivals`, `price_asc`, `price_desc`, `name`, `newest`.

---

### 3.3 Store API URL Config

**File:** `store/api_urls.py`

**Addition:** After categories, before Search:

```python
# Tags (shop sidebar)
path("tags/", api_views.api_tags, name="tags"),
```

---

## Part 4: Backoffice API (Django) — ProductTag CRUD

**App:** `bo`. Base URL: `/bo/api/` (see `config/urls.py`).

### 4.1 Permissions

**File:** `bo/models.py`

**Model:** `BackofficePermission` (proxy, no table). In `Meta.permissions` we added:

- `("view_product_tags", "Can view product tags (shop filters)")`
- `("manage_product_tags", "Can create/edit/delete product tags")`

No other models or fields changed.

---

### 4.2 Migration: Create Permissions and Assign to Groups

**File:** `bo/migrations/0003_add_product_tags_permissions.py`

**Purpose:** Ensure the two new permissions exist and are assigned to the correct groups. Idempotent (safe to run once).

**Forward (add_permissions_and_assign):**

- Get or create `Permission` for `view_product_tags` and `manage_product_tags` (content type `bo.backofficepermission`).
- Add **both** permissions to groups: **Store Manager**, **Marketing Editor**.
- Optional: `GROUPS_VIEW_TAGS` is an empty list; you can add group names there to grant view-only.

**Reverse (remove_assignments_and_permissions):** Remove these permissions from all groups, then delete the two permission records.

**Dependencies:** `("bo", "0002_create_staff_groups")`.

**Command to apply:** From project root (where `manage.py` is): `python manage.py migrate bo`

---

### 4.3 Tags CRUD Views

**File:** `bo/views_tags.py` (new file)

**Imports:** `json`, `JsonResponse`, `slugify`, `require_http_methods`, `log_action` (from `.audit`), `require_bo_perm` (from `.permissions`). Uses `store.models.ProductTag`.

**Helpers:**

- `_parse_json_body(request)` — returns `dict` or `None` (on invalid JSON).
- `_tag_to_dict(tag)` — returns `{"id", "name", "slug", "category", "created_at"}` (created_at ISO string).

**View 1: tags_list_or_create**

- **Route:** `GET` and `POST` `/bo/api/tags/`.
- **Decorator:** `@require_http_methods(["GET", "POST"])`, `@require_bo_perm("bo.view_product_tags")`.
- **GET:** Optional query param `category` (one of `water_type`, `species`, `depth_current`, `color`). Returns all tags (or filtered by category), ordered by category, name. Response: `{"results": [...], "count": N}`.
- **POST:** Requires `request.user.has_perm("bo.manage_product_tags")` (403 otherwise). Body: `{"name": str, "category": one of the four, "slug": str optional}`. Slug defaults to `slugify(name)` if missing. Validates name non-empty, category valid, slug unique, name unique. Creates tag, calls `log_action(..., action="product_tag.create", ...)`, returns 201 with `_tag_to_dict(tag)`.

**View 2: tag_detail**

- **Route:** `GET`, `PATCH`, `DELETE` `/bo/api/tags/<int:tag_id>/`.
- **Decorator:** `@require_http_methods(["GET", "PATCH", "DELETE"])`, `@require_bo_perm("bo.view_product_tags")`.
- **GET:** Returns 404 if tag not found, else `_tag_to_dict(tag)`.
- **PATCH:** Requires `bo.manage_product_tags`. Body can include `name`, `slug`, `category` (partial update). Validates slug uniqueness when changing. Saves, logs `product_tag.update`, returns updated dict.
- **DELETE:** Requires `bo.manage_product_tags`. Deletes tag, logs `product_tag.delete`, returns 204 with `{"ok": true}`.

**CSRF:** All write operations (POST/PATCH/DELETE) rely on Django’s CSRF middleware; the backoffice sends `X-CSRFToken` from the cookie.

---

### 4.4 Backoffice URL Config

**File:** `bo/api_urls.py`

**Imports:** Added `from .views_tags import tags_list_or_create, tag_detail`.

**New paths (at end of urlpatterns):**

```python
# Product tags (shop filter tags; staff with view_product_tags / manage_product_tags)
path("tags/", tags_list_or_create, name="bo_api_tags_list"),
path("tags/<int:tag_id>/", tag_detail, name="bo_api_tag_detail"),
```

---

## Part 5: Backoffice (Next.js) — Product Tags UI

### 5.1 API Client

**File:** `backoffice/src/lib/tags.ts` (new file)

**Types:** `ProductTagCategory`, `ProductTagItem`, `TagsListResponse`, `TagCreatePayload`, `TagUpdatePayload`, `CATEGORY_LABELS`.

**Functions:**

- `listTags(params?: { category?: ProductTagCategory })` — GET `/bo/api/tags/` (with optional `?category=`) with credentials. Returns `{ status, data }`.
- `createTag(payload)` — POST `/bo/api/tags/` with JSON body and CSRF headers. Returns `{ status, data, errorBody? }`.
- `patchTag(tagId, payload)` — PATCH `/bo/api/tags/<id>/` with JSON body and CSRF. Returns `{ status, data, errorBody? }`.
- `deleteTag(tagId)` — DELETE `/bo/api/tags/<id>/` with CSRF. Returns `{ status, errorBody? }`.

**CSRF:** `getCsrfToken()` from `@/lib/django`; header `X-CSRFToken` added for POST/PATCH/DELETE. Base URL from `djangoBaseUrl()`.

---

### 5.2 Settings Page: Product Tags Entry

**File:** `backoffice/src/app/(bo)/settings/page.tsx`

**Changes:**

- File made a client component: `"use client";` and use of `useMe()`.
- New section in the `sections` array: `{ href: "/settings/tags", icon: Tags, title: "Product Tags", description: "Manage shop filter tags (water type, species, environment).", permission: "bo.view_product_tags" }`.
- Sections are filtered by permission: `visibleSections = sections.filter(s => !s.permission || me.permissions?.includes(s.permission))`. So “Product Tags” appears only for users who have `bo.view_product_tags`.

**Imports added:** `Tags` from `lucide-react`, `useMe` from `@/components/bo/me-context`.

---

### 5.3 Product Tags Settings Page

**File:** `backoffice/src/app/(bo)/settings/tags/page.tsx` (new file)

**Purpose:** List all product tags with optional category filter; create and edit tags in a modal; delete with confirmation. Permission-gated: view requires `bo.view_product_tags`, create/edit/delete require `bo.manage_product_tags`.

**State:** `data` (results + count), `loading`, `categoryFilter`, `modalOpen`, `editingTag`, form fields (`formName`, `formSlug`, `formCategory`), `saving`, `error`, `deletingId`.

**Data:** `listTags({ category: categoryFilter })` when `canView`; refetches when `categoryFilter` or `canView` changes.

**UI:**

- If not `canView`: PageHeader “Product Tags” + card with message that user doesn’t have permission.
- If `canView`: PageHeader with optional “Add tag” button (only if `canManage`), category filter dropdown (All, then each category), then a table: Name, Slug, Category; if `canManage`, Actions column with Edit and Delete per row.
- Modal: title “Add tag” or “Edit tag”; form with Name (required), Slug (optional), Category (dropdown); Cancel and Save/Create. On submit, calls `createTag` or `patchTag`, then updates local state and closes modal. Delete calls `deleteTag` after confirm; updates state to remove the tag.

**No other routes or shared layout changes.**

---

## Part 6: Documentation Updates

### 6.1 Shop Catalog Roadmap

**File:** `docs/sprints/shop-catalog-page-roadmap.md`

**Edits:**

- In §2 (Main Shop Page Layout): Replaced the line about “Fine-tune and perfect” with: **Decision: Keep hero height as-is (no smaller hero for shop).** Hero image asset to be provided; any card/spacing tweaks to match design tokens.
- §10–11: Comparison with “ChatGPT” take and synthesis (hero, shape placement, featured row, sidebar, etc.) and an updated “Decisions to confirm” table. No code; planning only.

**No deletions** of sections; only additions and the one hero decision sentence.

---

### 6.2 Product Page Roadmap

**File:** `docs/sprints/product-page-roadmap.md`

**No changes** in this implementation. That doc remains the PDP (product detail page) roadmap. The **shop/catalog** work is documented in `shop-catalog-page-roadmap.md` and this summary.

---

## Part 7: API Reference (Quick)

### Store API (storefront)

| Method | Path | Purpose |
|--------|------|--------|
| GET | `/api/tags/` | List tags for sidebar; response `{ tags: { water_type: [], species: [], depth_current: [] } }`. |
| GET | `/api/products/?shape=&water_type=&species=&depth_current=&sort=&page=` | List products; tag params filter by ProductTag (AND). `sort` default not sent from frontend but backend accepts `best_sellers_14d`, etc. |

### Backoffice API (bo)

| Method | Path | Auth | Purpose |
|--------|------|------|--------|
| GET | `/bo/api/tags/?category=` | `bo.view_product_tags` | List tags (optional filter). |
| POST | `/bo/api/tags/` | `bo.manage_product_tags` + CSRF | Create tag; body `{ name, category [, slug] }`. |
| GET | `/bo/api/tags/<id>/` | `bo.view_product_tags` | One tag. |
| PATCH | `/bo/api/tags/<id>/` | `bo.manage_product_tags` + CSRF | Update tag (partial). |
| DELETE | `/bo/api/tags/<id>/` | `bo.manage_product_tags` + CSRF | Delete tag. |

---

## Part 8: File Checklist

**New files:**

- `storefront/src/features/shop/ShopSidebar.tsx`
- `bo/views_tags.py`
- `bo/migrations/0003_add_product_tags_permissions.py`
- `backoffice/src/lib/tags.ts`
- `backoffice/src/app/(bo)/settings/tags/page.tsx`
- `docs/sprints/shop-and-product-tags-implementation-summary.md` (this file)

**Modified files:**

- `storefront/src/app/products/page.tsx` — replaced with redirect.
- `storefront/src/components/CartDrawer.tsx` — `href` `/products` → `/shop`.
- `storefront/src/lib/api.ts` — added `TagsByCategory`, `fetchTags`.
- `storefront/src/features/shop/ShopPLP.tsx` — sidebar, sort, no shape cards, default sort, tag params.
- `storefront/src/app/shop/best-sellers/page.tsx` — import path `../../constants` → `../constants`.
- `store/api_views.py` — tag filter block in `api_products`; new `api_tags` view.
- `store/api_urls.py` — `path("tags/", ...)`.
- `bo/models.py` — two new permissions in `BackofficePermission`.
- `bo/api_urls.py` — imports and two `path`s for tags.
- `backoffice/src/app/(bo)/settings/page.tsx` — client component, Product Tags section, permission filter.
- `docs/sprints/shop-catalog-page-roadmap.md` — hero decision; §10–11 comparison and decisions.

**Unchanged but relevant:**

- `storefront/src/app/products/[slug]/page.tsx` — PDP; not modified.
- `storefront/src/app/shop/page.tsx` — layout only; still uses `ShopPLP preset="default"`.
- `store/models.py` — `ProductTag` model; no change.
- `store/admin.py` — ProductTag still registered in Django admin; no change.

---

## Part 9: How to Verify

1. **Redirect:** Open `/products` in the browser (no slug). You should be redirected to `/shop`.
2. **Cart:** Empty the cart, open the cart drawer; “Start Shopping” should go to `/shop`.
3. **Shop page:** Open `/shop`. You should see: hero, then sidebar (Water Type, Shape, Species, Environment) and product grid. Sidebar sections show “No options yet” until tags exist. Sort dropdown default “Best Selling”; changing sort updates URL and results. Applying shape/water/species/environment updates URL and filters products.
4. **Store tags API:** `GET /api/tags/` (no auth) returns `{ tags: { water_type: [], species: [], depth_current: [] } }`.
5. **Store products API:** `GET /api/products/?water_type=freshwater&sort=best_sellers_14d` (and similar) returns products filtered by tag and sort.
6. **Backoffice:** Log in as a user in Store Manager or Marketing Editor. Settings should show “Product Tags”. Open it; list tags (initially empty), add a tag (name, category, optional slug), edit, delete. Check that tags appear on the storefront sidebar after creation (and that products with those tags are filterable when you assign tags to products in Django admin).
7. **Migration:** `python manage.py migrate bo` should show `Applying bo.0003_add_product_tags_permissions... OK` (already applied once).

---

## Part 10: Related Docs

- **Shop/catalog planning:** `docs/sprints/shop-catalog-page-roadmap.md`
- **PDP planning:** `docs/sprints/product-page-roadmap.md`
- **Layout standards:** `docs/sprints/layout-unity-roadmap.md`

This implementation summary is the single place that describes **exactly** what was implemented and where. Use it for handoff, debugging, or future changes.
