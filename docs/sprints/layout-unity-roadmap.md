# Layout Unity Roadmap

**Goal:** Guarantee a consistent layout and visual structure across all storefront pages so the site feels unified and predictable.

**Scope:** Storefront app only. No code implementation in this phase—planning and roadmap only.

**Out of scope:** The **entire homepage** (`/`) is off limits. Homepage layout is not touched in this plan.

---

## 1. Standard: Page Hero / Hero Card (Your Requirement)

- **Reference:** Builder page (`BuilderHeroBand` + global `Navbar`).
- **Rule:** Every page (with documented exceptions) has a **hero band** at the top with:
  - **Same structure:** Full-width background image with gradient overlay (`from-black/60 via-black/35 to-black/80`), fixed height band (e.g. `h-[220px] sm:h-[260px] md:h-[300px]`), content centered in `Container` with top padding for nav clearance (`pt-28 sm:pt-32 md:pt-36`).
  - **Same chrome:** Nav bar and logo exactly as on the Builder page (no page-specific nav changes).
  - **Page-specific:** Each page supplies its own `imageSrc`, `title`, and optional `subtitle` (and optional eyebrow text). No change to nav/logo behavior or styling.
- **Component strategy:** Generalize `BuilderHeroBand` into a shared **PageHeroBand** (or keep the name and move it to a shared location) so all pages use the same component with different props.

---

## 2. Recommended Standard Elements (Beyond the Hero)

These recommendations keep layout, spacing, and visuals consistent without locking in every detail.

### 2.1 Main content wrapper

- **Current variance:** Builder uses `min-h-screen surface-wash text-slate-900` and then `Container` with `pb-12` and `mt-8 md:mt-12`. Shop/Category use `Container` with `py-8`. About/Contact use `max-w-2xl mx-auto py-20 px-4` (no `Container`, different width).
- **Recommendation:** Standardize on:
  - **Outer wrapper:** One of: `min-h-screen` + `surface-wash` (or a single agreed page background) for all content pages, so background and min-height are consistent.
  - **Inner:** `Container` for all main content (same max-width and horizontal padding everywhere).
  - **Spacing:** Agreed vertical rhythm: e.g. `mt-8 md:mt-12` below hero and `pb-12` (or similar) at bottom so content doesn’t sit flush against the footer.

### 2.2 Footer

- **Current state:** Single global `Footer` in root layout; same on every page.
- **Recommendation:** Keep as-is. Document that all storefront pages use the same footer unless we explicitly define exceptions (e.g. checkout success might differ later).

### 2.3 Page title and headings

- **Recommendation:** With a hero on every page, put the **page title** in the hero (and optional subtitle). In the main content area, use **h2** for the first section heading (or no h1 at all) to avoid duplicate “main title” and keep a clear hierarchy. Optionally document a single pattern for “hero title + optional hero subtitle + first content heading.”

### 2.4 Card / content panel styling

- **Current state:** Builder and Builder results use `rounded-[var(--radius-card)] border border-slate-200/70 bg-white` and `shadow-[var(--shadow-soft)]` / `shadow-[var(--shadow-float)]`.
- **Recommendation:** Standardize “content card” or “main panel” styling: use the same design tokens (radius, border, background, shadow) for the primary content block on each page so list/detail/forms all feel like the same surface.

### 2.5 Breadcrumbs (optional but useful)

- **Recommendation:** For nested routes (e.g. category slug, product slug, builder results), introduce a single **breadcrumb** component and a rule for placement (e.g. directly under the hero, inside the main content area). Not mandatory for v1 but good to call out in the roadmap so we don’t invent different patterns per feature.

### 2.6 Exceptions

- **Home:** **Out of scope.** The entire homepage layout is off limits for this plan; no changes.

- **Auth and utility:** Login, signup, password-reset, logout may use a **minimal or no hero** (e.g. simple heading bar or centered card only) so the focus stays on the form.
- **Checkout / Cart:** May use a **reduced hero** (e.g. thin bar with title only) or no hero, and possibly a different footer, to keep the flow focused. Document which variant we choose.
- **Color Library (`/colors`):** **Out of scope.** Page to be removed in future; color choice is inline on product listings.

### 2.7 Error, loading, and empty states (standard)

- **Problem:** The Navbar uses absolutely positioned children, so the header collapses and main content starts at the top of the viewport. Without a hero (or equivalent top block), error/loading/empty content appears behind the logo and nav.
- **Standard:** For any route that can render an **error**, **loading**, or **empty** state, use the **PageStateWithHero** layout so content is never behind the nav. The **footer** is always present (root layout); no extra work required.
- **Component:** `@/components/layout/PageStateWithHero` — same hero band as content pages (same image as `/shop` and `/stories`: `shop-hero.png` at 45%), then `Container` with `mt-8 md:mt-12 pb-12` and the state-specific content.
- **Content pattern:** For error/empty states, center the message and CTA on the page: wrap `children` in a flex container with `min-h-[60vh] flex flex-col items-center justify-center text-center`. Include a short heading (e.g. "Something went wrong" or "Product not found"), the message, and a primary CTA (e.g. "Back to Builder", "Back to Cart"). For loading states, center the spinner in the same min-height area.
- **Where applied:** Builder results (loading, error, empty); checkout (loading, initError); checkout success (Suspense fallback, payment failed); product `[slug]` (loading, product not found); category `[slug]` (loading, category not found). Use this pattern for any new error/loading/empty views.

---

## 3. Inventory of Current Pages (for rollout)

| Page / route | Hero today? | Main content wrapper | Notes |
|--------------|-------------|----------------------|--------|
| `/` (Home) | — | — | **Out of scope.** No changes. |
| `/builder` | BuilderHeroBand | `min-h-screen surface-wash` + Container | **Reference.** |
| `/builder/results` | BuilderHeroBand | Same as builder | Already aligned. |
| `/shop`, `/shop/new`, `/shop/best-sellers` | No | Container, py-8 | Add hero band; align wrapper. |
| `/category`, `/category/[slug]` | No | Container / varies | Add hero band; align wrapper. |
| `/products`, `/products/[slug]` | No | Varies | Add hero band; align wrapper. |
| `/limited`, `/bundles` | No | Varies | Add hero band; align wrapper. |
| `/colors` (Color Library) | — | — | **Out of scope.** Page to be removed; color choice is inline on product listings. |
| `/search` | No | Varies | Add hero band; align wrapper. |
| `/about`, `/contact` | No | max-w-2xl, custom | Add hero band; switch to Container + standard wrapper. |
| `/stories` | No | Varies | Add hero band; align wrapper. |
| `/account/*` (profile, login, signup, etc.) | No | Varies | Exception: minimal or no hero. |
| `/cart`, `/checkout`, `/checkout/success` | No | Varies | Exception: reduced or no hero. |

---

## 4. Implementation Roadmap (high level)

1. **Shared hero component**
   - Generalize Builder hero into a single **PageHeroBand** (or equivalent) used by Builder and all other content pages.
   - Ensure Navbar and logo remain unchanged and sit on top of this band the same way as on the Builder page.

2. **Content pages (shop, category, products, limited, bundles, search, about, contact, stories)**
   - Add PageHeroBand with page-specific image and title/subtitle.
   - Wrap main content in the agreed outer wrapper (`min-h-screen` + background) and `Container` with standard vertical spacing.
   - Use the standard card/panel tokens for the main content block where applicable.
   - **Do not change the homepage** (`/`); it remains out of scope.

3. **Exceptions**
   - Define and implement layout for account (and optionally cart/checkout): minimal or no hero, same nav/logo, same footer or documented variant.

4. **Polish**
   - Add breadcrumbs on nested routes if we adopt them.
   - Quick pass: ensure every page uses the same Container, spacing, and card tokens where relevant.

---

## 5. Design tokens to reuse (reference)

- **Hero gradient:** `from-black/60 via-black/35 to-black/80`
- **Hero heights:** `h-[220px] sm:h-[260px] md:h-[300px]`
- **Hero top padding (nav clearance):** `pt-28 sm:pt-32 md:pt-36`
- **Card:** `rounded-[var(--radius-card)] border border-slate-200/70 bg-white shadow-[var(--shadow-soft)]` / `shadow-[var(--shadow-float)]`
- **Page background:** `surface-wash` (or agreed alternative)
- **Container:** Existing `Container` (max-w-6xl 2xl:max-w-7xl + padding)

---

## 6. Risks, contentions, and future-proofing

Things that could break or cause friction later, and how to avoid them.

### 6.1 Adding content later

- **Container width:** We standardize on one `Container` (e.g. max-w-6xl). Some pages may later want a narrower width (e.g. contact form, long-form About) or a wider one. **Mitigation:** Define up front whether we support a variant (e.g. `Container narrow` for forms/text) or accept one width everywhere. If we don’t, we may have to refactor when someone says the form “looks too wide.”
- **Card vs full-bleed:** The standard is a “content card” (rounded, bordered panel). Some pages may need full-width sections (e.g. a wide grid, a banner). **Mitigation:** Treat the card as the default for the *primary* content block; allow that the content area can also contain full-width sections inside the same `Container` when needed. Don’t assume “exactly one card per page.”
- **Multiple sections:** Contact might be hero + one card; Shop might be hero + filters + grid + pagination. **Mitigation:** The “content card” is a styling pattern, not a single DOM node. The main content area can have multiple stacked sections (cards, full-width blocks, etc.); we’re only standardizing the outer wrapper and the look of the main panel when we use it.

### 6.2 Breadcrumbs

- **Placement:** If we add breadcrumbs later without a decided placement, we may have to change spacing (e.g. add margin above content) and get inconsistent layout between pages with and without breadcrumbs. **Mitigation:** Decide placement now (e.g. “below hero, above main content, in a thin strip”). When building the standard layout, reserve that slot (e.g. a dedicated area with consistent min-height or padding). When we add the breadcrumb component later, we drop it in; pages without breadcrumbs leave the slot empty so spacing stays the same and nothing “jumps.”
- **Visual consistency:** Breadcrumbs below the hero will sit on `surface-wash`; inside the hero they’d need light text. **Mitigation:** Prefer “below hero” so one breadcrumb style (dark text on light) works everywhere and we don’t need hero-specific styling.

### 6.3 Layout opt-in, not forced

- **Account / checkout:** These are exceptions (minimal or no hero). If the hero is ever applied in a shared layout that wraps all routes, those pages would incorrectly get a full hero. **Mitigation:** Apply the standard layout (hero + wrapper) at the *page level* or via an opt-in wrapper component that only content pages use. Do not put the hero in the root layout so account and checkout stay exempt without special overrides.

### 6.4 Hero content and z-index

- **Interactive content in the hero:** Right now the hero is title/subtitle (and optional image). If we later add buttons, links, or dropdowns inside the hero, they must not sit under the Navbar. **Mitigation:** Keep hero content simple (text + optional CTA). If we add interactive elements, ensure they use a z-index below the nav (or document that hero content is non-interactive).

---

## 7. Summary

- **Must-have:** Every content page has a header/hero card like the Builder page (same structure and nav/logo; per-page image and title/subtitle).
- **Recommended:** Same main content wrapper (background + `Container` + vertical spacing), page title in hero with consistent heading hierarchy, standard card/panel tokens, global footer unchanged, and documented exceptions for account and checkout/cart. **Homepage is out of scope.**
- **Optional:** Breadcrumbs on nested routes.
- **Future-proofing:** See §6 for risks (container width, card vs full-bleed, breadcrumb placement, layout opt-in, hero z-index) and mitigations.
- **Next step:** When moving to implementation, start by extracting/generalizing the hero component and then apply it page by page using the inventory above.

---

## 8. Deferred — priority for later

**Shop / Category / Builder taxonomy and navigation.** Pinned for a later pass. Decisions to make when we pick this up:

- **Taxonomy:** Categories = Freshwater, Saltwater; sub-categories = species (e.g. Perch, Pike, Zander). Align nav and URLs with this.
- **Nav:** Consider replacing “Categories” with “By Species” (or “By Category” → Fresh/Salt then species) so Shop is the single discovery path; category slugs as SEO/marketing landing pages.
- **Shared components:** Use same product grid/PLP for `/shop` and `/category/[slug]`; allow filters on category pages (e.g. `/category/perch?shape=curly_tail_grub`).
- **Builder vs Shop:** Builder = guided, scenario-based (water → species → depth/current → results/bundle). Shop = browse by taxonomy. Same tags, different intent; avoid redundancy by framing Builder as “recommendation” and Shop as “browse the catalog.”
- **Fate of `/category` index:** Keep page but remove from main nav, or remove page; link species from Shop dropdown only.
