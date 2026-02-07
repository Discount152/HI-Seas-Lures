# Front-End Layout Handoff for ChatGPT

**Purpose:** This document describes the **current** state of the storefront front-end layout after all implemented changes. Use it to analyze, extend, or modify the layout with no room for error or misunderstanding. Every section specifies file paths, element structure, class names, copy, and behavioral conditions.

**Stack:** Django templates, Tailwind CSS (CDN), custom CSS in `base.html`. No React/Vue; no build step.

---

## 1. File Locations

| File | Role |
|------|------|
| `store/templates/store/base.html` | Global layout: `<head>`, CSS variables and utility classes, top utility bar, **navigation bar (with logo)**, mobile menu, `<main>`, footer, cart drawer, scripts. |
| `store/templates/store/home.html` | Homepage: extends `base.html`, defines `{% block content %}` with Hero band, Builder section, Shop by Shape, Top Selling, Stories, About preview. |
| `store/templates/store/_shape_card.html` | Include for a single “Shop by Shape” card; used in a loop from `home.html`. |
| `store/static/store/images/logo.png` | Site logo (used in nav). |
| `store/static/store/images/banner-image.png` | Hero and sidebar card imagery. |

All layout-critical markup lives in `base.html` and `home.html`. The rest of this document describes exactly what is in those files.

---

## 2. Base Template (`store/templates/store/base.html`)

### 2.1 CSS (in `<head>`)

**Variables (`:root`):**
- `--border: rgba(255,255,255,.08);`
- `--muted: rgba(255,255,255,.72);`
- `--brand-indigo: #4F46E5;`
- `--brand-teal: #2DD4BF;`
- `--radius-lg: 14px;`
- `--shadow-soft: 0 12px 30px rgba(0,0,0,.35);`

**Utility classes:**
- **`.card`** — `background: rgba(15,22,35,.88); border: 1px solid var(--border);`
- **`.muted`** — `color: var(--muted);`
- **`.btn-grad`** — Primary CTA: `background: linear-gradient(90deg, var(--brand-indigo), var(--brand-teal)); color: #0b1020; border: 1px solid rgba(255,255,255,.10); box-shadow: 0 10px 24px rgba(79,70,229,.22);`
- **`.btn-grad:hover`** — `opacity: .95;`
- **`.btn-solid`** — Secondary: `background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.14); color: #fff;`
- **`.btn-solid:hover`** — `background: rgba(255,255,255,.12);`
- Cart drawer classes (`.cart-drawer`, `.cart-drawer-open`, `.cart-backdrop-visible`) — unchanged from original.

### 2.2 Top Utility Bar (above nav)

- **Location:** Directly after `<body>`, before the nav.
- **Markup:** `<div class="absolute top-4 right-4 z-50 hidden sm:flex items-center gap-4">` containing:
  - EN | EUR selector (with ▾)
  - Instagram icon link
  - Facebook icon link
- **Behavior:** Desktop/small-tablet only (`hidden sm:flex`). Not inside the `max-w-6xl` container.

### 2.3 Navigation Bar (critical for alignment)

- **Wrapper:** `<nav class="w-full bg-black relative z-50 py-4 md:py-4" style="box-shadow: 0 -1px 0 0 white;">`
  - There is **no** bottom white line/shadow. Only a **top** white line: `0 -1px 0 0 white`. The bottom shadow was explicitly removed.

- **Inner container (alignment key):**  
  `<div class="max-w-6xl mx-auto px-4 flex items-center justify-between gap-4 w-full">`  
  This is the **same** width and horizontal padding as the Hero and main content (`max-w-6xl mx-auto px-4`). The **left edge of the logo** is therefore aligned with the **left edge of the Hero panel** and the Builder card.

- **Order of children inside the nav container:**
  1. **Logo (first, left):**
     - `<a href="/" class="flex items-center shrink-0" aria-label="Home">`
     - `<img src="{% static 'store/images/logo.png' %}" alt="All Seas Lures" class="h-36 md:h-48 w-auto object-contain max-w-[660px] md:max-w-[840px]" ... />`
     - Fallback: `<span class="text-lg font-semibold text-white" style="display:none;">All Seas Lures</span>` (shown if image fails).
     - Logo is **inside** the nav bar, **in front of** (to the left of) the nav links. Size is large: `h-36` (9rem) / `h-48` (12rem) with generous max-widths.

  2. **Desktop nav links (center):**
     - `<div class="hidden md:flex flex-1 justify-center items-center gap-6 text-white">`
     - Links: Home, Shop (dropdown), Limited, Contact, Stories, About us (muted). Same URLs and dropdown structure as before.

  3. **Desktop right icons:**
     - `<div class="hidden md:flex items-center gap-2 text-white shrink-0">`
     - Search, Account dropdown, Cart. Unchanged behavior.

  4. **Mobile row:**
     - `<div class="flex md:hidden w-full justify-between items-center px-4">`
     - Hamburger + Cart. On mobile, the logo still appears (first in flex order), then this row fills the rest.

- **Summary:** Logo was moved from a **separate block above the nav** into the **nav bar** as the first element. Its left edge aligns with the Hero panel because both use `max-w-6xl mx-auto px-4`. Bottom nav shadow removed; only top border remains.

### 2.4 Main and Footer

- **Main:** `<main class="max-w-6xl mx-auto px-4 sm:px-6 py-8">` — messages block, then `{% block content %}`.
- **Footer:** Unchanged (copyright, optional docs link).

### 2.5 Cart Drawer and Scripts

- Cart drawer (backdrop + aside), dropdown and mobile menu behavior, cart JS: **unchanged**. Not part of the layout handoff.

---

## 3. Home Page (`store/templates/store/home.html`)

`home.html` extends `base.html` and fills `{% block content %}`. Structure below is in order.

### 3.1 Hero Band (above-the-fold)

- **Section:**  
  `<section class="w-screen relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] bg-black py-10 md:py-12">`  
  Full-width black band; **not** inside `<main>`.

- **Container:**  
  `<div class="max-w-6xl mx-auto px-4">`  
  Then:  
  `<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">`

- **Left column — Hero panel:**  
  `<div class="lg:col-span-8">`  
  - Inner: rounded panel with background image and overlay.
  - **Image:** `{% static 'store/images/banner-image.png' %}` (e.g. fishing lures banner), `object-cover`, full area.
  - **Overlay:**  
    `<div class="absolute inset-0 bg-black/45 flex flex-col justify-center items-center text-center p-7 md:p-10">`  
    So: **all hero content is centered** (heading, subline, button).

- **Hero copy (exact):**
  - **H1:** `Find your perfect bait.`
  - **Subline (one line):** `Hawaiian design, global success.`  
    (Previously “Built for Benelux waters. 30+ colors. Fast shipping.” — that was **removed** and replaced by this single line.)
  - **CTA:** One button only: **“Start the Builder”** — `class="px-5 py-2.5 rounded font-medium transition-colors btn-grad"`, `href="#builder"`.  
    The button row uses `justify-center` so the button is **centered**.

- **Right column — Sidebar:**  
  `<div class="lg:col-span-4 flex flex-col space-y-4">`  
  Two cards stacked vertically.

### 3.2 Sidebar Card 1: Limited Drop

- **Wrapper:**  
  `<div class="card rounded-2xl p-5 md:p-6">`  
  - **Title:** `Limited Drop` (centered, `text-lg font-semibold tracking-tight text-center`).

- **If `show_limited_drop` is True:**
  - Subline: `LIVE NOW - ONLY 5 DAYS LEFT!` (muted, uppercase, tracking).
  - Image block: `h-16 rounded-lg bg-white/10 border border-white/10`, image `banner-image.png` (or equivalent).
  - CTA: **“SHOP LIMITED DROP”** — full-width, `btn-grad`, links to `{% url 'store:limited' %}`.

- **If `show_limited_drop` is False:**
  - Subline: `No drop live right now.`
  - Placeholder block: same `h-16` box with text “Lure image” (muted).
  - CTA: **“View limited”** — **not** a plain text link. It is a **gradient button** matching “Start the Builder”: `class="inline-block w-full text-center px-5 py-2.5 rounded font-medium transition-colors btn-grad"`, same `href="{% url 'store:limited' %}"`.

### 3.3 Sidebar Card 2: Shipping / Shop Bundles

- **Wrapper:**  
  `<div class="card rounded-2xl p-5 md:p-6">`  
  - **Line 1 (centered):**  
    `Free shipping over {{ free_shipping_threshold_formatted|default:"€50.00" }}`  
    Class: `text-sm font-medium text-center`.
  - **Image block:**  
    Between the text and the button: `mt-3 mb-4 h-16 rounded-lg bg-white/10 border border-white/10`, with `banner-image.png` (same style as Limited Drop image block). This is the **placeholder image** between “Free shipping over…” and the button.
  - **CTA:** **“SHOP BUNDLES”** — `class="inline-block w-full text-center px-5 py-2.5 rounded font-medium transition-colors btn-grad"`, links to `{% url 'store:bundles' %}`.  
  So: **same gradient as “Start the Builder”** (not `btn-solid`).

### 3.4 Builder Section (left-aligned with Hero)

- **Section:**  
  `<section id="builder" class="mt-10 scroll-mt-24">`  
  - **Container:**  
    `<div class="max-w-6xl mx-auto px-4">`  
    Then:  
    `<div class="grid grid-cols-1 lg:grid-cols-12 gap-6">`  
    Then:  
    `<div class="lg:col-span-8">`  
  So the Builder **card** sits in the **same** 8-column left column as the Hero panel. The **left edge of the Builder card** aligns with the **left edge of the Hero panel** (and with the logo in the nav).

- **Card:**  
  `<div class="card rounded-2xl p-7 md:p-8 max-w-3xl">`  
  - Title: “Where do you fish?” (uppercase, muted).
  - Intro line, then water type (Freshwater/Saltwater), Target species (Perch, Zander, Pike, All-round), Depth & Current (Shallow/Mid/Deep). Each option shows stars (e.g. ★★★★★).  
  - Result block: “Recommended shape:” + dynamic name + **“VIEW RECOMMENDED BAITS”** with `btn-grad`.  
  Builder behavior (JS) and IDs are unchanged; only layout and alignment are specified here.

### 3.5 Shop by Shape

- **Section:**  
  `<section class="mt-12">`  
  - Container: `max-w-6xl mx-auto px-4`.
  - Heading: “Shop by Shape”, subline “Choose a shape, then pick your color.”
  - Filter pills (Freshwater, Saltwater, Perch, Zander, Pike, UV, Natural).
  - Grid: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-6` of shape cards via `{% include "store/_shape_card.html" with shape=s highlight=False %}`.

### 3.6 Top Selling (Bestsellers)

- **Section:**  
  `<section id="bestsellers" class="mt-12 scroll-mt-24">`  
  - “Top Selling” heading, product grid (e.g. 4 columns on large). No “Shop Bestsellers” button in the Hero; this section is unchanged in structure.

### 3.7 Stories and About Preview

- Stories: “Stories from the Water”, grid of placeholders, “See all stories” link.
- About: short muted copy, “Learn more” link.  
  Both sections unchanged in layout intent.

---

## 4. Shape Card Include (`store/templates/store/_shape_card.html`)

- **Expects:** `shape` (slug, name, tagline, tags), optional `highlight`.
- **CTA:** “CHOOSE COLOR >” uses **`btn-solid`** (not gradient). Link: `{% url 'store:shop' %}?shape={{ shape.slug }}#shape-{{ shape.slug }}`.
- Card shows stars, “30+ colors”, color dots, etc. Layout and styling unchanged from prior implementation.

---

## 5. Design Rules Summary (for ChatGPT)

1. **Alignment:**  
   Nav logo, Hero panel, and Builder card all share the same horizontal start: content lives in `max-w-6xl mx-auto px-4`, and Hero/Builder use `lg:col-span-8` so their left edges align.

2. **Primary CTAs (gradient):**  
   “Start the Builder”, “SHOP LIMITED DROP”, “View limited” (when no drop), “SHOP BUNDLES”, and Builder result “VIEW RECOMMENDED BAITS” all use **`btn-grad`** and similar padding (`px-5 py-2.5 rounded` or equivalent). No `btn-solid` on these.

3. **Secondary / cards:**  
   Shape cards use **`btn-solid`** for “CHOOSE COLOR >”. Other secondary elements use borders or muted styles as in the templates.

4. **Hero:**  
   Centered layout: `items-center text-center`, single subline “Hawaiian design, global success.”, one centered “Start the Builder” button. No “Shop Bestsellers” in Hero; no “30+ colors. Fast shipping.” in hero copy.

5. **Sidebar:**  
   “Free shipping over…” is **centered**. Both sidebar cards have an **image block** (h-16, rounded, border) between copy and CTA where specified. All sidebar CTAs are gradient buttons.

6. **Nav:**  
   Logo is **inside** the nav bar, **first** (left). Only **top** white border on nav; **no** bottom white shadow. Logo size: `h-36 md:h-48`, `max-w-[660px] md:max-w-[840px]`.

7. **Django context:**  
   - `show_limited_drop` — controls Limited Drop card copy and CTA (gradient “SHOP LIMITED DROP” vs gradient “View limited”).
   - `free_shipping_threshold_formatted` — used in “Free shipping over …” (default `"€50.00"`).
   - `shapes` — used in nav dropdown and Shop by Shape grid.
   - Other context (e.g. `featured` for Top Selling) unchanged.

---

## 6. What Was Removed or Replaced (for clarity)

- **Removed:** Standalone logo block **above** the nav (logo now lives **inside** the nav, left).
- **Removed:** Bottom white line/shadow on the nav (`0 1px 0 0 white`).
- **Removed:** “Shop Bestsellers” from the Hero.
- **Removed:** Hero copy “30+ colors. Fast shipping.” and “Built for Benelux waters.”  
- **Replaced:** Hero copy with single line: “Hawaiian design, global success.”  
- **Replaced:** Hero alignment from left-aligned to **centered** (text and button).  
- **Replaced:** “View limited” from text link to **gradient button** when no drop.  
- **Replaced:** “SHOP BUNDLES” from `btn-solid` to **`btn-grad`**.  
- **Replaced:** “Free shipping over…” from left-aligned to **centered**.  
- **Added:** Placeholder/image block **between** “Free shipping over…” and “SHOP BUNDLES” in the Shipping card.  
- **Added:** Builder section wrapped in same grid/column as Hero so Builder card **left edge aligns with Hero**.

This document reflects the **exact** current state of the front-end layout. Use it as the single source of truth for analysis or further changes.
