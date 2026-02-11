# Storefront UI and layout update 2/9/26 — v2

**Purpose:** Handoff packet of all homepage layout and UI changes from this session. Use for diffs, future edits, or handoff to another AI/developer.

**Stack:** Next.js 16, React 19, Tailwind CSS v4, TypeScript  
**Project:** HI Seas Lures storefront (fishing lures e-commerce)

---

## Executive summary

The homepage hero uses a full-bleed underwater banner image (flush to the top of the page, no black bar). Hero content (heading, tagline, CTA) is centered and transparent with text shadow. The navbar has a semi-transparent bar (30% opacity, soft gradient edges) and a logo overlay that sits above the nav bar. The logo is a transparent PNG served from the storefront. Shop by Shape (6 transparent cards in 2×3 grid) and the sidebar (Limited Drop + Free shipping) share one section; on desktop, Shop by Shape is left (8 cols), sidebar right (4 cols), both layered over the hero. On mobile, sidebar is above with 2 cards side-by-side, Shop by Shape below in 3×2. The first row of Shop by Shape cards aligns with the viewport bottom (green line alignment).

---

## Files modified

| File | Role |
|------|------|
| `storefront/src/app/page.tsx` | Home page — hero, Shop by Shape, sidebar |
| `storefront/src/app/globals.css` | Utility classes, overlays |
| `storefront/src/app/layout.tsx` | Root layout — main has pt-0 pb-8 |
| `storefront/src/components/Navbar.tsx` | Logo overlay, semi-transparent nav bar |
| `storefront/public/images/hero-banner.png` | Hero image |
| `storefront/public/images/logo.png` | Logo (transparent PNG, served by Next.js) |
| `store/static/store/images/logo.png` | Logo copy for Django (optional) |

---

## 1. Hero band

### Structure

```tsx
<section className="relative z-0 w-screen left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] pt-0 pb-10 md:pb-12 overflow-hidden">
  <div className="w-full">
    <img src="/images/hero-banner.png" alt="" className="block w-full h-auto" />
  </div>
  <div className="absolute inset-0 pointer-events-none vignette-overlay" />
  <div className="absolute inset-0 pointer-events-none hero-navbar-gradient" />
  <div className="absolute inset-0 flex flex-col justify-start items-center text-center px-4 pt-[180px]">
    {/* heading, tagline, CTA */}
  </div>
</section>
```

### Critical details

| Aspect | Value | Notes |
|--------|-------|------|
| **Top padding** | `pt-0` | No top padding on hero — prevents black bar at top of page |
| **Bottom padding** | `pb-10 md:pb-12` | Keeps bottom spacing |
| **Breakout** | `w-screen left-1/2 right-1/2 -ml-[50vw] -mr-[50vw]` | Full-bleed |
| **Black bar fix** | `pt-0` instead of `py-*` | Hero `py` was creating a transparent gap that showed body (#000); `pt-0` removes it |
| **Overlays** | `vignette-overlay`, `hero-navbar-gradient` | From globals.css |
| **Content** | `hero-text-shadow` for readability | |

---

## 2. Layout (main)

```tsx
<main className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 sm:px-6 pt-0 pb-8">
  {children}
</main>
```

- **pt-0** — No top padding so hero can sit flush at top
- **pb-8** — Bottom padding retained

---

## 3. Navbar

### Structure

- **Header** — Wrapper with `relative z-50 w-full`. No spacer; header has 0 flow height (children are absolute).
- **Nav bar** — Absolutely positioned at `top-[50px] md:top-[74px]` so nav links align with logo vertical center. Semi-transparent with gradient edges.
- **Logo overlay** — Absolutely positioned at `top-0`, separate from nav bar, with `bg-transparent`.

### Nav bar styling

```tsx
<nav
  className="absolute left-0 right-0 top-[50px] md:top-[74px] w-full py-4 md:py-4"
  style={{
    background: "linear-gradient(to bottom, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.3) 20%, rgba(0,0,0,0.3) 80%, rgba(0,0,0,0.12) 100%)",
  }}
>
```

- **~30% opacity** in center; **~12%** at top/bottom for soft edges
- **No box shadow** (removed earlier)

### Logo overlay

```tsx
<div className="pointer-events-none absolute inset-x-0 top-0 bg-transparent">
  <div className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 py-4 md:py-4 flex items-center min-h-[52px] md:min-h-[60px] relative bg-transparent">
    <Link href="/" aria-label="Home" className="pointer-events-auto flex items-center shrink-0">
      <img
        src="/images/logo.png"
        alt="HI Seas Lures"
        className="h-36 md:h-48 w-auto object-contain max-w-[660px] md:max-w-[840px]"
        onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
      />
    </Link>
  </div>
</div>
```

### Logo details

| Aspect | Value |
|--------|-------|
| **Source** | `/images/logo.png` — from `storefront/public/images/` (Next.js serves it) |
| **Format** | Transparent PNG (RGBA with alpha channel) |
| **Sizing** | `h-36 md:h-48` (144px / 192px), `w-auto object-contain` |
| **Max width** | `max-w-[660px] md:max-w-[840px]` |
| **Logo card** | `bg-transparent` on overlay containers |

### Desktop nav

- `md:pl-44` on nav links div to reserve space for logo and avoid overlap
- `ml-auto` on mobile hamburger/cart so it stays right of logo

### Mobile menu

- `pt-36` top padding
- `z-40` (below header z-50)

---

## 4. Shop by Shape + sidebar

### Container

```tsx
<section className="relative z-10 max-w-6xl 2xl:max-w-7xl mx-auto px-4 -mt-[calc(45vh+18rem)]">
```

- **z-10** — Renders above hero (z-0)
- **-mt-[calc(45vh+18rem)]** — Pulls section up so first row of cards aligns with viewport bottom (green line)

### Layout

- **Desktop:** `lg:grid-cols-12` — Shop by Shape 8 cols, Sidebar 4 cols, top-aligned
- **Mobile:** Sidebar above (order-1), Shop by Shape below (order-2); sidebar uses `grid-cols-2` for 2 cards side-by-side

### Shop by Shape cards

```tsx
className="bg-transparent border border-white/25 rounded-xl p-3 lg:p-4 hover:translate-y-[-2px] transition block hero-text-shadow"
```

- **Transparent** — `bg-transparent`, `border-white/25`
- **Icon box** — `bg-white/5 border border-white/15` (subtle inner box)

### Sidebar

- Limited Drop card and Free shipping card
- Images: `block w-full h-auto object-contain opacity-90`
- Uses `hero-text-shadow` for text over hero

---

## 5. Globals (globals.css)

### Overlays

```css
.vignette-overlay {
  background:
    radial-gradient(ellipse at center, rgba(0, 0, 0, 0) 35%, rgba(0, 0, 0, 0.6) 100%),
    linear-gradient(to bottom, rgba(0, 0, 0, 0.35) 0%, transparent 10%, transparent 55%, rgba(0, 0, 0, 0.4) 75%, rgba(0, 0, 0, 0.95) 100%),
    linear-gradient(to right, rgba(0, 0, 0, 0.5) 0%, transparent 40%, rgba(0, 0, 0, 0.5) 100%);
}

.hero-navbar-gradient {
  background: linear-gradient(to bottom, rgba(0, 0, 0, 0.35) 0%, transparent 70px);
}

.hero-text-shadow {
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.8), 0 4px 12px rgba(0, 0, 0, 0.6);
}
```

### Body

- `background: #000` — Any transparent/unpainted area shows black

---

## 6. Logo asset notes

- **Transparent PNG required** — Logo must have an RGBA alpha channel. PNGs with solid black backgrounds will show a black rectangle.
- **Verification** — Use PIL/ImageMagick to confirm: `Mode: RGBA`, `Alpha extrema: (0, 255)`.
- **Fallback for opaque logos** — `mix-blend-lighten` can hide black if a transparent asset is not available (not used in current implementation).

---

## 7. Design decisions / gotchas

| Issue | Resolution |
|-------|------------|
| Black bar at top | Hero had `py-*` creating a transparent band; changed to `pt-0 pb-*` |
| Logo black background | Logo PNG had opaque black; replaced with transparent PNG |
| Nav bar height | No spacer; header has 0 height; nav and logo are absolute |
| Shop by Shape position | `-mt-[calc(45vh+18rem)]` for first-row alignment with viewport bottom |
| Logo separate from nav | Logo in overlay layer; nav bar positioned at `top-[50px] md:top-[74px]` for vertical alignment with logo center |

---

## 8. Page section order

1. Hero band (full-bleed, flush to top)
2. Shop by Shape + Sidebar (overlapping hero, z-10)
3. Bestsellers
4. Stories teaser
5. About preview
