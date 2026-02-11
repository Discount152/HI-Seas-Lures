# Storefront UI and layout update 2/9/26

**Purpose:** Complete, unambiguous handoff of all homepage layout changes implemented in this thread. Use for accurate diffs, future edits, or handoff to another AI/developer. Leave no room for error.

**Stack:** Next.js 16, React 19, Tailwind CSS v4, TypeScript  
**Project:** HI Seas Lures storefront (fishing lures e‑commerce)

---

## EXECUTIVE SUMMARY

The homepage hero uses a full-bleed underwater banner image (full width, full image visible, top-aligned) that extends behind a transparent navbar. Hero content (heading, tagline, CTA) is centered and fully transparent, with text shadow for readability. The builder was removed. Below the hero, Shop by Shape (6 cards in 2×3 grid, scaled down) and the sidebar (Limited Drop + Free shipping, transparent, scaled up) share one container: on desktop, Shop by Shape is left and sidebar right, top-aligned; on mobile, sidebar is above with two cards side-by-side, Shop by Shape below in 3×2. Sidebar images use `w-full h-auto object-contain`—no fixed height. Hero image lives in `public/images/hero-banner.png`.

---

## IMPLEMENTATION SUMMARY (ALL CHANGES)

| # | Change | Files |
|---|--------|-------|
| 1 | Full-bleed hero with new banner image | page.tsx, public/images/hero-banner.png |
| 2 | Vignette + top gradient overlays | globals.css, page.tsx |
| 3 | Removed hero card; transparent content + text shadow | page.tsx, globals.css |
| 4 | Hero pulled up to overlap navbar | page.tsx |
| 5 | Navbar transparent | Navbar.tsx |
| 6 | Builder removed | page.tsx |
| 7 | Sidebar moved out of hero; combined with Shop by Shape | page.tsx |
| 8 | Desktop: Shop by Shape left (8 cols), Sidebar right (4 cols) | page.tsx |
| 9 | Mobile: Sidebar above (2 cards side-by-side), Shop by Shape below (3×2) | page.tsx |
| 10 | Shop by Shape cards scaled down; Sidebar cards scaled up | page.tsx |
| 11 | Sidebar images: w-full h-auto, no fixed height | page.tsx |
| 12 | CTA "Shop Baits" with shadow + hover scale | page.tsx |
| 13 | Adjust-later priority doc | docs/adjust-later-priority.md |

---

## 1. FILES MODIFIED

| File | Role |
|------|------|
| `storefront/src/app/page.tsx` | Home page component — hero, sidebar, Shop by Shape, etc. |
| `storefront/src/app/globals.css` | Global styles, custom utility classes |
| `storefront/src/components/Navbar.tsx` | Transparent navbar over hero |
| `storefront/public/images/hero-banner.png` | New hero image (Next.js public folder) |
| `docs/adjust-later-priority.md` | Priority items marked "adjust later" |

---

## 2. HERO BAND — COMPLETE SPEC

### 2.1 Structure

```tsx
<section className="w-screen relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] -mt-[240px] md:-mt-[280px] py-10 md:py-12 overflow-hidden">
  {/* Image: full width, natural height — drives section height */}
  <div className="w-full">
    <img src="/images/hero-banner.png" alt="" className="block w-full h-auto" />
  </div>
  <div className="absolute inset-0 pointer-events-none vignette-overlay" />
  <div className="absolute inset-0 pointer-events-none hero-navbar-gradient" />

  {/* Hero content - top aligns with green line (~180px from top) */}
  <div className="absolute inset-0 flex flex-col justify-start items-center text-center px-4 pt-[180px]">
    <div className="px-8 py-10 md:px-12 md:py-12">
      <h1 className="hero-text-shadow ...">Find your perfect bait.</h1>
      <p className="hero-text-shadow muted ...">Hawaiian design, global success.</p>
      <Link href="/shop" className="... btn-grad shadow-lg hover:scale-105 transition-transform">Shop Baits</Link>
    </div>
  </div>
</section>
```

### 2.2 Key Details

| Aspect | Value | Notes |
|--------|-------|-------|
| **Section** | NO `bg-black` | Critical: section must NOT have `bg-black` or background image is hidden |
| **Breakout** | `w-screen left-1/2 right-1/2 -ml-[50vw] -mr-[50vw]` | Full-bleed across viewport |
| **Pull-up** | `-mt-[240px]` (mobile), `-mt-[280px]` (md+) | Extends hero to viewport top; overlaps navbar; no top padding (image aligns to top) |
| **Background image** | `/images/hero-banner.png` | From `storefront/public/images/` (not Django) |
| **Image** | `block w-full h-auto` in flow | Full image; width = page width; height from aspect ratio; top-aligned; image drives hero height |
| **Background z-index** | `-z-10` on container | Image and overlays sit behind content |
| **Vignette** | `.vignette-overlay` | Fades edges to black |
| **Top gradient** | `.hero-navbar-gradient` | Soft fade (~70px), 0.35 opacity — minimal coverage so image shows at top |
| **Hero content** | Fully transparent | No card, no backdrop; `pt-[180px]` so top of text aligns with green line (~180px from top) |
| **CTA** | "Shop Baits" → `/shop` | Has `shadow-lg` and `hover:scale-105` |
| **Hero height** | Driven by image | Image `w-full h-auto`; section height = image height + py |

### 2.3 Builder Removed

The bait builder (water type + species selector) was removed. It will live on its own page later. No `#builder` link or section.

---

## 3. SHOP BY SHAPE + SIDEBAR — COMBINED SECTION

### 3.1 Layout Rules

| Breakpoint | Shop by Shape | Sidebar | Order |
|------------|---------------|---------|-------|
| **Desktop (lg+)** | LEFT, 8 cols | RIGHT, 4 cols | Shop by Shape left, Sidebar right |
| **Mobile** | BELOW sidebar | ABOVE | Sidebar first, Shop by Shape second |

### 3.2 Structure

```tsx
<section className="mt-8 max-w-6xl 2xl:max-w-7xl mx-auto px-4">
  <div className="flex flex-col lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
    {/* Shop by Shape - order-2 on mobile (below), order-1 on desktop (left) */}
    <div className="order-2 lg:order-1 lg:col-span-8">
      <h2>Shop by Shape</h2>
      <p>Choose a shape, then pick your color.</p>
      <div className="grid grid-cols-3 lg:grid-cols-3 gap-2 lg:gap-3">
        {/* 6 shape cards - 2 rows of 3 */}
      </div>
    </div>

    {/* Sidebar - order-1 on mobile (above), order-2 on desktop (right) */}
    <div className="order-1 lg:order-2 lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-3 mb-6 lg:mb-0">
      {/* Limited Drop card */}
      {/* Free shipping card */}
    </div>
  </div>
</section>
```

### 3.3 Shop by Shape Cards

| Property | Value |
|----------|-------|
| Grid | `grid-cols-3` (2 rows × 3 cols) on all breakpoints |
| Card | `.card rounded-xl p-3 lg:p-4` |
| Icon container | `h-16 lg:h-20`, `rounded-lg`, `bg-white/5 border border-white/10` |
| Icon | `w-8 h-8 lg:w-10 lg:h-10` muted SVG |
| Name | `font-medium text-sm` |
| Tagline | `text-[10px] lg:text-xs`, `line-clamp-2` |
| Tags | `s.tags.slice(0, 2)` shown, `text-[9px]` |
| Link | `href={/shop?shape=${s.slug}}` |

### 3.4 Sidebar Cards — CRITICAL

**Cards are fully transparent.** No `.card` class, no background. Use `.hero-text-shadow` on all text for readability.

**Mobile:** Two cards side by side (`grid-cols-2`)  
**Desktop:** Two cards stacked (`lg:grid-cols-1`)

#### Limited Drop Card

- **When product exists:** Title, "LIVE NOW!", product image, product name, "SHOP LIMITED DROP" button
- **When no product:** "No drop live right now.", placeholder image, "View limited" button

#### Free shipping Card

- Title: "Free shipping over {threshold}"
- Image (bundles/lures)
- "SHOP BUNDLES" button

#### Sidebar Image Scaling — MANDATORY

**Container:** NO fixed height. NO `flex items-center justify-center`.

```tsx
<div className="mt-3 mb-3 w-full rounded-lg border border-white/20 overflow-hidden">
  <img className="block w-full h-auto object-contain opacity-90" ... />
</div>
```

**Rules:**
- Wrapper: `w-full overflow-hidden` only
- Image: `block w-full h-auto object-contain opacity-90`
- `h-auto` ensures height scales with image aspect ratio; width matches card

**Reference:** `store/templates/store/home.html` and `docs/sprints/limited-drops-image-fix-prompt-sanity-check.md`

### 3.5 Mobile Alignment

Both sidebar and Shop by Shape use the same container (`max-w-6xl mx-auto px-4`). Result:
- Left of Limited Drop = Left of first Shop by Shape card
- Right of Free shipping = Right of last Shop by Shape card

---

## 4. NAVBAR

| Property | Value |
|----------|-------|
| Background | `bg-transparent` (NOT `bg-black`) |
| Bottom border | `boxShadow: "0 -1px 0 0 rgba(255,255,255,0.08)"` |
| z-index | `z-50` (above hero) |
| Logo, links, icons | Unchanged — white text over hero via top gradient |

---

## 5. GLOBALS.CSS — ADDITIONS

```css
/* Full-bleed vignette overlay for hero banners */
.vignette-overlay {
  background:
    radial-gradient(ellipse at center, rgba(0, 0, 0, 0) 35%, rgba(0, 0, 0, 0.6) 100%),
    linear-gradient(to bottom, rgba(0, 0, 0, 0.35) 0%, transparent 10%, transparent 55%, rgba(0, 0, 0, 0.4) 75%, rgba(0, 0, 0, 0.95) 100%),
    linear-gradient(to right, rgba(0, 0, 0, 0.5) 0%, transparent 40%, rgba(0, 0, 0, 0.5) 100%);
}

/* Thin top gradient — soft fade at very top, minimal coverage */
.hero-navbar-gradient {
  background: linear-gradient(to bottom, rgba(0, 0, 0, 0.35) 0%, transparent 70px);
}

/* Text shadow for hero/sidebar text over image */
.hero-text-shadow {
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.8), 0 4px 12px rgba(0, 0, 0, 0.6);
}
```

---

## 6. HERO IMAGE

- **Path:** `storefront/public/images/hero-banner.png`
- **Reference in code:** `src="/images/hero-banner.png"`
- **Source:** Next.js `public/` folder (not Django media). Served from root.
- **Content:** Underwater seahorse lure scene (deep blues, teals, coral)

---

## 7. DATA / API

- `fetchHome()` → `HomeData` with: `featured`, `limited_drop_product`, `shapes`, `free_shipping_threshold_formatted`
- `djangoMediaUrl()` for product/placeholder images from Django
- No `BUILDER_MAPPING`, `SHAPE_NAMES`, or water/species state — builder removed

---

## 8. SECTIONS BELOW (UNCHANGED)

- **Bestsellers:** `data.featured` via `ProductCard`, grid `lg:grid-cols-4`
- **Stories teaser:** 6 placeholder blocks, "See all stories" link
- **About preview:** Short blurb, "Learn more" link

---

## 9. ADJUST LATER (PRIORITY)

| Item | Location | Action |
|------|----------|--------|
| Hero text shadow | `.hero-text-shadow` in globals.css | Adjust strength, color, or swap for subtle backdrop if needed |

See `docs/adjust-later-priority.md` for full list and instructions.

---

## 10. PITFALLS TO AVOID

1. **Hero section `bg-black`** — Will hide the background image. Do not add.
2. **Sidebar image fixed height** — Do not use `h-24`, `h-20`, etc. on image containers. Use `w-full h-auto` on the image.
3. **Sidebar `.card` class** — Sidebar cards are transparent. Do not add `.card`.
4. **Builder** — Do not reintroduce builder on homepage without explicit request.
5. **Hero image path** — Use `/images/hero-banner.png`, not `djangoMediaUrl(...)`.

---

## 11. RESPONSIVE BREAKPOINTS

- `sm`: 640px
- `md`: 768px
- `lg`: 1024px
- `xl`: 1280px
- `2xl`: 1536px

Content width: `max-w-6xl 2xl:max-w-7xl` (1152px / 1280px)

---

## 12. FULL PAGE.TSX STRUCTURE (SECTION ORDER)

1. Hero band (full-bleed, overlaps navbar)
2. Shop by Shape + Sidebar (shared container, grid)
3. Bestsellers
4. Stories teaser
5. About preview

---

*End of handoff. Use this document as the single source of truth for homepage layout behavior and implementation.*
