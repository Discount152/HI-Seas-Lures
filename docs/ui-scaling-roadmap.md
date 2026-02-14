# UI Scaling Roadmap - Devices and Screen Resolutions

A detailed, phase-by-phase plan to make the HI Seas Lures storefront scale well across devices and resolutions. This document includes diagrams (Mermaid), image specifications for future visuals, and step-by-step execution guidance. **No code implementation here - documentation only.**

---

## Executive summary

We are scaling the storefront UI so it works reliably on phones (from 320px), tablets, desktops, and large screens. The approach is **mobile-first**, **token-driven**, and **phase-ordered**: we document breakpoints and tokens first, then fix layout primitives (Container, Section), then global chrome (Navbar, Footer, CartDrawer), then homepage, then shopping and builder flows, then remaining pages and shared UI. Each phase has a clear scope, a short checklist (overflow, touch targets, typography), and a regression check at 320px and 1280px. The diagrams in this doc show breakpoint bands, token flow, app structure, phase order, the per-phase execution loop, testing flow, layout-safety checks, and the phase timeline - so we stay efficient and avoid rework.

---

## Current state assessment

### Stack and tooling

- **Framework:** Next.js 16, React 19.
- **Styling:** Tailwind CSS v4, with `@import "tailwindcss"` and no separate `tailwind.config` (Tailwind v4 uses CSS-based configuration).
- **Font:** Inter via `next/font/google`, exposed as `--font-inter` and used in `@theme inline` as `--font-sans`.

### Layout primitives

- **Container** ([storefront/src/components/ui/Container.tsx](storefront/src/components/ui/Container.tsx)): `mx-auto max-w-6xl px-4 sm:px-6 2xl:max-w-7xl`. Single shared content-width wrapper.
- **Section** ([storefront/src/components/ui/Section.tsx](storefront/src/components/ui/Section.tsx)): Vertical padding variants (`compact`, `dense`, `default`, `feature`) and tone variants (`light`, `dark`, `darkAlt`). Only the `feature` size uses a breakpoint today (`py-28 md:py-28`).

### Design tokens

- **Location:** [storefront/src/app/globals.css](storefront/src/app/globals.css).
- **Current tokens:** Brand colours (`--brand-indigo`, `--brand-teal`), radii (`--radius-lg`, `--radius-card`, `--radius-pill`), shadows (`--shadow-soft`, `--shadow-float`), and font (`--font-sans` via `@theme inline`). No spacing scale or breakpoint reference is documented in tokens yet.

### Components already using breakpoints

Responsive classes (`sm:`, `md:`, `lg:`, `xl:`, `2xl:`) appear in many files, including:

- **Chrome:** Navbar, Footer, CartDrawer.
- **Home:** Hero, FeaturedProducts, HighlightsRow, Newsletter, TrustBar, ValueSection, ProductImageRotator, page.tsx.
- **Shopping:** ShopPLP, category pages, products list/detail, cart, checkout (page + CheckoutForm), checkout success.
- **Builder:** BuilderPage, BuilderHeroBand, BuilderStep1/2/3, WaterTypeCard, BundleResultsPage, builder results page.
- **Account:** login, signup, profile, password-reset.
- **Other:** search, limited, contact, about, colors, bundles, stories.
- **UI primitives:** Container, Section, Button, Input.

So the codebase is already **mobile-aware**; the work is to **standardise, fill gaps, and systematise** rather than retrofit from scratch.

### Gaps

- **No single breakpoint doc:** Breakpoints are implied by Tailwind defaults; not written down in one place for the project.
- **No fluid typography:** Font sizes are fixed per breakpoint where used; no clamp-based or token-based fluid scale.
- **Builder and checkout density:** Form-heavy and layout-sensitive; may need extra attention at small widths and for touch targets.
- **Inconsistent content width:** Some pages use `max-w-6xl` / `2xl:max-w-7xl`, others use `max-w-4xl`, `max-w-md`, `max-w-lg`, `max-w-2xl` directly - acceptable for narrow forms but worth being intentional.

---

## Goals and success criteria

### Per viewport band

| Viewport band      | Width range   | Outcomes |
|--------------------|---------------|----------|
| **Small phone**    | 320px-480px   | No horizontal scroll; body text readable without zoom; primary actions and nav have touch targets at least 44x44px; critical paths (browse, cart, checkout, builder) usable. |
| **Tablet**         | 768px-1024px  | Comfortable reading and tap targets; layouts use space without feeling empty or cramped; no unexpected layout jumps at breakpoint boundaries. |
| **Desktop**        | 1280px+       | Content width capped and centred (e.g. max-w-6xl / 7xl); typography and spacing consistent; no ultra-wide stretch of text or media. |
| **Large / 4K**     | 1920px+       | Same as desktop; optional refinements (e.g. slightly larger max-width or controlled scaling) if we choose. |

### Done definition

- No horizontal scroll at 320px on critical paths (home to product to cart to checkout; builder; account login/signup).
- Touch targets for primary actions and nav meet minimum size (e.g. 44x44px) where applicable.
- Body text and key UI text meet readability expectations (e.g. body at least 16px on mobile).
- Layout and typography feel consistent across the priority components and pages listed in this doc.
- One documented breakpoint and (where added) spacing/type reference for future work.

---

## Breakpoint and scaling strategy

### Standard breakpoint set

Use **Tailwind's default breakpoints** as the single source of truth:

| Prefix | Min width | Typical use |
|--------|-----------|-------------|
| (default) | 0px   | Mobile-first base |
| `sm:`  | 640px  | Large phones / small tablets |
| `md:`  | 768px  | Tablets, "desktop" nav often starts here |
| `lg:`  | 1024px | Desktop |
| `xl:`  | 1280px | Large desktop |
| `2xl:` | 1536px | Wide desktop (e.g. max-w-7xl) |

Document these in one place (this doc and, if we add token comments, in `globals.css`) so all work references the same thresholds.

### Rules

- **Mobile-first:** Base styles for the smallest viewport; then `sm:`, `md:`, `lg:`, `xl:`, `2xl:` for larger. Avoid desktop-first overrides that fight Tailwind.
- **Content max-width:** Keep or explicitly adopt current behaviour: main content `max-w-6xl`, optionally `2xl:max-w-7xl`; forms (login, signup, checkout) can use narrower `max-w-*` where appropriate.
- **Touch targets:** Minimum **44x44px** (or equivalent padding) for primary actions and nav on touch devices; document in the same place as breakpoints.
- **Optional fluid typography:** If desired, define a small set of fluid font sizes (e.g. `clamp()`) in design tokens for headings so they scale smoothly between breakpoints without many manual overrides.

### Diagram 1 - Breakpoint bands and content width

```mermaid
flowchart LR
  subgraph viewports [Viewport width]
    V0["0-640px"]
    V1["640-768px"]
    V2["768-1024px"]
    V3["1024-1280px"]
    V4["1280px+"]
  end

  subgraph bands [Band]
    M[Mobile]
    T[Tablet]
    D[Desktop]
    W[Wide]
  end

  V0 --> M
  V1 --> M
  V2 --> T
  V3 --> D
  V4 --> W

  M --> C1["px-4"]
  T --> C2["px-4 / sm:px-6"]
  D --> C3["max-w-6xl"]
  W --> C4["2xl:max-w-7xl"]
```

*Content width and padding: mobile uses full width with horizontal padding (e.g. px-4); from sm upward padding can increase (e.g. sm:px-6); at desktop and wide, content is constrained by max-w-6xl / 2xl:max-w-7xl.*

### Image 1 - Breakpoint behavior (content width)

**Section:** Breakpoint and scaling strategy (this section).

**Spec:** Single image or 3-4 small frames showing the same page (e.g. homepage or a product list) at **320px**, **768px**, and **1280px** with content width and padding annotated (e.g. "max-w-6xl", "px-4", "px-6"). Can be wireframes or cropped screenshots with overlays.

**Purpose:** Visual anchor for "what we mean" by responsive content width.

**Placeholder:** Add image when ready at path: `docs/images/ui-scaling-breakpoints.png`

---

## Design tokens (extend only)

### Current tokens (do not remove or rename)

- **Brand:** `--brand-indigo`, `--brand-teal`.
- **Radii:** `--radius-lg`, `--radius-card`, `--radius-pill`.
- **Shadows:** `--shadow-soft`, `--shadow-float`.
- **Font:** `--font-sans` via `@theme inline` (Inter).

### What to add (only what scaling needs)

- **Spacing scale (optional):** If we want a single source for section/container padding, add a small set of spacing variables (e.g. `--space-section`, `--space-container`) and use them in Section, Container, and key pages. Otherwise, keep using Tailwind spacing classes consistently.
- **Breakpoint reference:** Document Tailwind breakpoints (and any overrides) in this doc; optional short comment in `globals.css` pointing to this doc.
- **Optional type / fluid vars:** Typography scale (sizes + line-heights) and/or fluid size variables for headings (e.g. `clamp()` for hero or section titles). Add only if we commit to fluid type.

### What not to change

- Existing brand colours, radii, shadows, and font variable - no renames or behaviour change for current consumers.

### Diagram 2 - Design token flow

```mermaid
flowchart TB
  subgraph source [Single source of truth]
    Root["globals.css :root"]
    Theme["@theme inline"]
  end

  Root --> Tailwind["Tailwind utilities"]
  Theme --> Tailwind
  Tailwind --> Consumers["Components"]

  subgraph consumers [Consumers]
    Container["Container"]
    Section["Section"]
    Button["Button"]
    Other["Navbar, Footer, etc."]
  end

  Consumers --> Container
  Consumers --> Section
  Consumers --> Button
  Consumers --> Other

  Future["Future: spacing scale, type scale (optional)"]
  Root -.->|"extend only"| Future
  Future -.-> Tailwind
```

*Tokens flow from `globals.css` (:root, @theme) into Tailwind and then into components. New tokens (spacing, type) extend the same source without replacing existing ones.*

---

## Component and page inventory

### By category

| Category | Items |
|----------|--------|
| **Layout primitives** | Container, Section |
| **Chrome** | Navbar, Footer, CartDrawer |
| **Homepage sections** | Hero, HighlightsRow, TrustBar, FeaturedProducts, ValueSection, Newsletter, ProductImageRotator |
| **Shopping** | ShopPLP, category list, category [slug], products list, products [slug] (PDP), cart page, checkout page, CheckoutForm, checkout success |
| **Builder** | BuilderPage, BuilderHeroBand, BuilderStep1, BuilderStep2, BuilderStep3, WaterTypeCard, BundleResultsPage, builder results page |
| **Account** | login, signup, profile, password-reset, logout |
| **Other pages** | search, limited, contact, about, colors, bundles, stories |
| **Shared UI** | Button, Input, Card, QuantitySelector, ColorSwatchSelector, and other `src/components/ui/*` |

### Diagram 3 - App layout and component hierarchy

```mermaid
flowchart TB
  Layout["Root layout"]
  Layout --> Navbar["Navbar"]
  Layout --> Main["main"]
  Layout --> Footer["Footer"]
  Layout --> CartDrawer["CartDrawer"]

  Main --> PageContent["Page content"]
  PageContent --> Container["Container / Section"]
  Container --> Home["Home sections"]
  Container --> Shop["Shop / PLP / PDP"]
  Container --> Builder["Builder flow"]
  Container --> Account["Account pages"]
  Container --> Other["Other pages"]
```

*Where scaling touches the tree: layout (Navbar, main, Footer, CartDrawer) wraps all pages; inside main, Container/Section wrap page-level content (home, shop, builder, account, other).*

---

## Priority order and dependencies

We tackle work in this order so that **one fix propagates** and we **avoid rework**:

1. **Layout primitives first** - Container and Section define content width and vertical rhythm for almost every page. Fixing them once prevents repeated fixes elsewhere.
2. **Chrome next** - Navbar, Footer, and CartDrawer are on every page. Stabilising them gives a consistent frame before we touch page content.
3. **Homepage third** - Highest visibility and a reference for patterns (hero, grids, sections) used elsewhere.
4. **Shopping flows fourth** - Critical for conversion (PLP to PDP to cart to checkout); test on real device widths.
5. **Builder fifth** - Form-heavy and layout-sensitive; benefits from already-stable layout and chrome.
6. **Remaining pages sixth** - Account, about, contact, search, etc.; lower risk, follow same patterns.
7. **Shared UI audit seventh** - Buttons, inputs, selectors; fix once here to improve every page.
8. **Final pass eighth** - Documentation update and any remaining viewport quirks.

### Diagram 4 - Phase dependency (what before what)

```mermaid
flowchart LR
  P0["Phase 0: Doc and tokens"]
  P1["Phase 1: Layout"]
  P2["Phase 2: Chrome"]
  P3["Phase 3: Home"]
  P4["Phase 4: Shopping"]
  P5["Phase 5: Builder"]
  P6["Phase 6: Rest"]
  P7["Phase 7: UI audit"]
  P8["Phase 8: Final"]

  P0 --> P1
  P1 --> P2
  P2 --> P3
  P3 --> P4
  P4 --> P5
  P5 --> P6
  P6 --> P7
  P7 --> P8
```

*Each phase feeds into the next; layout blocks chrome, chrome blocks homepage, and so on.*

---

## Per-phase execution (how we will do it)

For **each phase**:

1. **Scope** - List the exact files/components in scope (e.g. Container.tsx, Section.tsx for Phase 1).
2. **Objective** - One sentence (e.g. Ensure content width and padding behave at all breakpoints).
3. **Checklist** - Apply the same short list where relevant:
   - No horizontal scroll at 320px (and at breakpoint boundaries).
   - Touch targets at least 44x44px for primary actions and nav.
   - Body text readable (e.g. at least 16px on mobile).
   - Overflow and truncation handled (e.g. long labels, tables).
4. **Done gate** - Run critical path at 320px and 1280px; fix any regressions before moving to the next phase.
5. **No scope creep** - Do not refactor unrelated code or add features in the same change set.

### Diagram 5 - Per-phase execution loop

```mermaid
flowchart TB
  Scope["Scope phase: files and components"]
  Checklist["Apply checklist: overflow, touch, type"]
  Regression["Regression at 320px and 1280px"]
  Done{"Done?"}
  Next["Next phase"]

  Scope --> Checklist
  Checklist --> Regression
  Regression --> Done
  Done -->|Yes| Next
  Done -->|No| Checklist
```

*Each phase: scope it, apply the checklist, run regression; only then move on.*

---

## Testing and QA

### Viewport list

| Width | Device intent | Notes |
|-------|----------------|--------|
| 320px | Small phone | Minimum; must not scroll horizontally |
| 375px | Phone | Common iPhone viewport |
| 414px | Phone | Larger phone |
| 768px | Tablet | Breakpoint boundary |
| 1024px | Tablet / small desktop | Breakpoint boundary |
| 1280px | Desktop | Content max-width in effect |
| 1920px | Wide | Optional |

Test at **exactly** the breakpoint (e.g. 768px) and 1px either side to catch off-by-one layout flips.

### Critical paths

- Home to product list/detail to cart to checkout.
- Builder flow (all steps and results).
- Account: login, signup, profile, password reset.

### Per-page checklist (where applicable)

- Layout: no horizontal scroll; content width and padding correct.
- Touch: primary actions and nav at least 44x44px.
- Typography: body and key UI text readable.
- Focus: keyboard focus visible where applicable.
- Overflow: long text and media handled (truncation, wrapping, or scroll).

### Regression strategy

After each phase, run the critical paths at **320px** and **1280px**. Log issues; fix before starting the next phase. No need for new tooling at start; manual testing + DevTools is enough. Add viewport tests or screenshot automation later if desired.

### Image 2 - Viewport test matrix

**Section:** Testing and QA (this section).

**Spec:** Table or grid: rows = viewport widths (320, 375, 414, 768, 1024, 1280, 1920), columns = "Device intent" (small phone, phone, tablet, desktop, wide) and optionally "Critical path pass/fail". Can be a simple Markdown table (as above) plus an optional screenshot of DevTools device toolbar at each size.

**Purpose:** Checklist at a glance; placeholder for later screenshot if desired.

### Diagram 6 - Testing flow

```mermaid
flowchart TB
  PhaseDone["Phase complete"]
  Test320["Critical path at 320px"]
  Test1280["Critical path at 1280px"]
  Log["Log issues"]
  Fix["Fix before next phase"]
  NextPhase["Next phase"]

  PhaseDone --> Test320
  PhaseDone --> Test1280
  Test320 --> Log
  Test1280 --> Log
  Log --> Fix
  Fix --> NextPhase
```

*After each phase: run critical path at 320px and 1280px, log issues, fix, then proceed.*

---

## Risks and mitigations

| Risk | Cause | Mitigation |
|------|--------|-------------|
| **Horizontal scroll** | Fixed widths, large images, content that doesn't wrap | Use `max-w-full`, `overflow-hidden` where appropriate; flexible layouts (flex/grid with `min-w-0` on children where needed). |
| **Text too small** | Body or UI text below ~16px on mobile | Use a type scale or fluid tokens; avoid one-off small classes for body text. |
| **Layout breaks at breakpoint boundaries** | Off-by-one or missing breakpoint | Test at exactly the breakpoint (e.g. 768px) and 1px either side. |
| **Touch targets too small** | Buttons/links without enough padding or size | Ensure nav, footer, and form actions have at least 44x44px or equivalent padding. |
| **Images and aspect ratios** | Images forcing overflow or layout shift | Use Next.js `Image` with appropriate `sizes`; avoid fixed dimensions that exceed viewport. |
| **Z-index and overlays** | Mobile menu or drawer clipping or conflicting | Test Navbar mobile menu and CartDrawer at multiple widths; ensure stacking context is correct. |
| **Form UX on mobile** | Cramped or hard-to-use inputs | Appropriate input types and sizes; ensure checkout and builder forms have enough spacing and touch targets. |

Document any project-specific gotchas (e.g. "builder step 2 grid breaks at 600px") in this doc or a short "scaling notes" file so future work doesn't repeat mistakes.

### Image 3 - Touch target (44x44px)

**Section:** Breakpoint and scaling strategy, or Risks and mitigations (this section).

**Spec:** Diagram or screenshot: one tappable element (e.g. nav link or button) with a **44x44px** box overlaid and labeled min 44x44pt. Can be generated or drawn.

**Purpose:** Make touch target requirement unambiguous.

**Placeholder:** Add image when ready at path: `docs/images/ui-scaling-touch-target.png`

### Diagram 7 - Layout safety checks (decision tree)

```mermaid
flowchart TB
  Q1{"Fixed width on container?"}
  Q2{"Overflow possible?"}
  Q3{"Touch target 44px or more?"}
  Q4{"Body text 16px or more?"}
  Safe["Likely safe"]
  Review["Review or fix"]

  Q1 -->|Yes| Q2
  Q1 -->|No| Q3
  Q2 -->|Yes| Review
  Q2 -->|No| Q3
  Q3 -->|No| Review
  Q3 -->|Yes| Q4
  Q4 -->|No| Review
  Q4 -->|Yes| Safe
```

*Quick "is this change safe?" guide: fixed width and overflow risk to review; touch target or body text too small to review.*

### Image 4 (optional) - Before/after or problem example

**Section:** Risks and mitigations (this section).

**Spec:** Side-by-side or single frame: Bad (e.g. horizontal scroll at 320px or tiny link) vs Good (wrapped, adequate target). Optional; include only if it adds clarity.

**Purpose:** Illustrate common pitfalls and desired outcome.

**Placeholder:** Add image when ready at path: `docs/images/ui-scaling-before-after.png`

---

## Phase 0 and hybrid approach (locked-in decisions)

These decisions are the source of truth for how we combine fluid scaling with breakpoints. Mobile experience stays unchanged.

### Hybrid approach

- We use **fluid scaling** (e.g. `clamp()`, viewport-relative units) for smooth scaling between and beyond breakpoints.
- We keep **breakpoints** for discrete layout changes (e.g. nav, columns, visibility).
- **Mobile:** All current mobile behavior and styles stay as-is. Fluid tokens use a **minimum** that matches current mobile so small viewports are unchanged.

### 1. Fluid vs breakpoint classes

- **Fluid** for global typography and section/container spacing only.
- **Breakpoints** for layout and visibility only (columns, nav, show/hide).
- Do not apply fluid and breakpoint-based type to the same element. When we introduce fluid, we use it only where we explicitly define it (e.g. body, headings, section padding); existing component-level type stays until we touch that component.

### 2. Capping fluid tokens

- Fluid tokens use `clamp(min, preferred, max)`.
- We set a **max** so the value stops growing at roughly our max content width (e.g. viewport around 1280px). Above that, the token stays at max and does not grow further on ultra-wide screens.

### 3. Touch targets

- When adding fluid spacing that affects buttons, links, or nav, the **minimum** must keep tap areas at least 44x44px on mobile. We do not shrink existing mobile padding for tap targets.

### 4. Builder and checkout forms

- Use fluid only for **section-level** padding in builder and checkout.
- Keep **form** typography and **input** spacing on breakpoints (or a very conservative clamp) until we have explicitly tested those flows at several widths.

### 5. Documentation

- Document when to use fluid vs breakpoints (as above) so the team has one convention.

### 6. Testing

- Add in-between widths to the test list (e.g. 600px, 900px, 1440px) and do a quick resize pass on critical paths so fluid behavior does not introduce odd wrapping or overflow.

### 7. Viewport units

- Use `vw` for type and padding, not for full-width layout. Avoid `100vw` for critical layout to prevent scrollbar-related issues.

---

## Phased rollout summary

| Phase | Focus | Key deliverables | Exit criteria |
|-------|--------|-------------------|----------------|
| **0** | Document breakpoints & tokens; optional token tweaks | This doc; single breakpoint reference; optional spacing/type tokens | No UI change; source of truth in place |
| **1** | Layout primitives (Container, Section) | Container and Section scale correctly at all breakpoints | No horizontal scroll; padding/max-width correct at 320, 768, 1280 |
| **2** | Navbar, Footer, CartDrawer | Chrome stable on all screens | Touch targets and overflow checked; mobile menu and drawer work at key widths |
| **3** | Homepage sections | Hero, TrustBar, FeaturedProducts, etc. | Homepage looks correct at 320, 768, 1280; no regressions |
| **4** | Shopping flows (PLP, PDP, cart, checkout) | Browse to cart to checkout usable | Critical path passes at 320px and 1280px |
| **5** | Builder flow | Builder steps and results | Builder usable on small screens; forms and grids scale |
| **6** | Account & remaining pages | login, signup, profile, about, contact, etc. | Same checklist; no regressions on critical path |
| **7** | Shared UI components audit | Button, Input, QuantitySelector, etc. | Buttons and inputs meet touch/readability rules |
| **8** | Final pass and documentation | Update this roadmap with "done" notes; list remaining quirks | All phases complete; doc updated; known issues listed |

Between phases: run critical-path checks at 320px and 1280px to catch regressions before moving on.

### Diagram 8 - Phase timeline

```mermaid
flowchart LR
  P0["0: Doc"]
  P1["1: Layout"]
  P2["2: Chrome"]
  P3["3: Home"]
  P4["4: Shop"]
  P5["5: Builder"]
  P6["6: Rest"]
  P7["7: UI"]
  P8["8: Final"]

  P0 --> P1 --> P2 --> P3 --> P4 --> P5 --> P6 --> P7 --> P8
```

*Sequential order: Doc to Layout to Chrome to Home to Shop to Builder to Rest to UI audit to Final. (Actual duration is per phase.)*

---

## Phase 1 outline - Layout primitives (Container, Section)

Phase 1 makes the two layout primitives the stable base for all pages: content width and vertical rhythm scale correctly at every viewport; no horizontal scroll; padding and max-width behave as defined in the roadmap.

### Scope (files and components)

- [storefront/src/components/ui/Container.tsx](storefront/src/components/ui/Container.tsx)
- [storefront/src/components/ui/Section.tsx](storefront/src/components/ui/Section.tsx)

No other files in Phase 1. Pages that use Container/Section will benefit automatically once these are updated.

### Current behavior (baseline)

- **Container:** `mx-auto max-w-6xl px-4 sm:px-6 2xl:max-w-7xl`. Single wrapper; horizontal padding steps up at `sm:`; max width steps up at `2xl:`.
- **Section:** Vertical padding only via `SIZE_MAP` (compact, dense, default, feature). No responsive padding today except `feature` (py-28 md:py-28). Tone variants (light, dark, darkAlt) are layout-agnostic.

### Objective

- Ensure content width and horizontal padding behave correctly at 320px, 768px, and 1280px (and at breakpoint boundaries).
- Optionally introduce fluid spacing tokens (per Phase 0) and use them in Container and/or Section so padding scales smoothly between breakpoints while staying capped. If we do not add fluid tokens in Phase 0, Phase 1 only verifies and, if needed, tweaks existing breakpoint values so they match the documented breakpoint set.
- Ensure Section vertical padding is consistent and does not cause overflow or cramped layout at 320px.

### Checklist (before calling Phase 1 done)

- No horizontal scroll at 320px on any page that uses only Container/Section for content width.
- Padding and max-width correct at 320px, 768px, and 1280px (and at 1px either side of breakpoints if we changed values).
- Touch targets: N/A for Container/Section themselves (they are layout wrappers only).
- Body text: N/A for this phase (Container/Section do not set font size).
- Overflow: Long content inside Container wraps; Section does not force overflow.

### Optional (if Phase 0 added fluid tokens)

- Container horizontal padding could use a fluid token (e.g. `clamp(1rem, 4vw, 1.5rem)`) with min/max chosen so mobile stays the same and large viewports are capped.
- Section vertical padding could use a fluid token for one or more size variants so spacing scales smoothly; minimum must preserve current mobile density.

### Exit criteria

- No horizontal scroll at 320px on critical paths (home, a category page, a product page).
- Container and Section behave as documented at 320, 768, and 1280; no regressions at key breakpoint boundaries.
- Done gate: run critical path at 320px and 1280px; fix any issues before Phase 2.

---

## Phase 2 outline - Chrome (Navbar, Footer, CartDrawer)

Phase 2 makes the shell that appears on every page stable at all viewports: no horizontal scroll, touch targets met for primary actions and nav, and mobile menu and cart drawer working at key widths.

### Scope (files and components)

- [storefront/src/components/Navbar.tsx](storefront/src/components/Navbar.tsx)
- [storefront/src/components/Footer.tsx](storefront/src/components/Footer.tsx)
- [storefront/src/components/CartDrawer.tsx](storefront/src/components/CartDrawer.tsx)

No other files in Phase 2. Shared UI (Button, Input) used inside chrome are not changed here; Phase 7 audits those.

### Current behavior (baseline)

- **Navbar:** Absolute over hero; logo overlay; desktop nav (Home, Shop dropdown, Limited, Contact, Stories, About), search, user dropdown, cart. Mobile: hamburger + cart; full-screen menu with links and search. Some links use `min-h-[44px]`; mobile hamburger/cart use `p-3`. Dropdowns at `z-[100]`; mobile menu at `z-40`.
- **Footer:** Two inner blocks with `max-w-6xl 2xl:max-w-7xl mx-auto px-4 sm:px-6` (same as Container). Top: brand + 3 link columns (`md:grid-cols-[2fr_3fr]`, `sm:grid-cols-3`). Bottom: copyright + Privacy/Terms/Support. No `<Container>` component used.
- **CartDrawer:** Backdrop `z-[60]`; drawer `w-full sm:w-96` at `z-[70]`, `overflow-y-auto` on items. Header close button `p-1`. Quantity +/- and remove use `px-2 py-1` / `p-1`. Primary actions use Button component.

### Objective

- No horizontal scroll at 320px and 768px for Navbar, Footer, and CartDrawer.
- Touch targets at least 44x44px for primary actions and nav (hamburger, cart, main nav links, Footer links, drawer close, quantity controls, remove). Fix or document any exceptions.
- Mobile menu opens/closes and scrolls correctly at 320px; no clipping.
- Cart drawer full-width on small screens, opens/closes and scrolls; no clipping.
- Footer layout and spacing correct at 320, 768, 1280.
- No layout jumps or overlap at breakpoint boundaries (e.g. 767px vs 768px).
- Optional: refactor Footer to use `<Container>` for consistency with Phase 1 (same visual result).

### Checklist (before calling Phase 2 done)

- No horizontal scroll at 320px (and 768px) for Navbar, Footer, CartDrawer.
- Touch targets: hamburger, cart, mobile menu links, Footer links, drawer close, quantity +/- and remove meet 44x44px or we document an exception.
- Mobile menu: opens, closes, scrolls; content not clipped; no overlap with logo/bar.
- Cart drawer: full width on mobile; opens, closes; item list scrolls; no horizontal overflow.
- Footer: grid and links readable and tappable at 320, 768, 1280.
- Quick check at 767px and 769px for nav/logo; fix any jump or overlap.

### Possible conflicts (and how we avoid them)

- **Navbar vs Hero:** Navbar is absolutely positioned over the hero. If we change nav height or `top`, we may need to confirm hero spacing (e.g. `pt-24`) so content is not hidden. Phase 2 scope is chrome only; adjust hero only if we change nav dimensions and see overlap.
- **Z-index:** Navbar z-50, mobile menu z-40, CartDrawer backdrop z-60, drawer z-70. Leave order as-is unless we find a stacking bug.
- **Footer and Container:** If we refactor Footer to use `<Container>`, keep the same max-width and padding so layout is unchanged.
- **CartDrawer and shared UI:** We do not change Button or Input in Phase 2; we only fix the drawer layout and its own controls (close, quantity, remove).

### Exit criteria

- No horizontal scroll at 320px (and 768px) for Navbar, Footer, CartDrawer.
- Touch targets and overflow checked; mobile menu and drawer work at 320, 768, 1280.
- Done gate: run critical path (e.g. home, open menu, open cart) at 320px and 1280px; fix any issues before Phase 3.

---

## Image and diagram index

Use this index to add or update visuals later. Each diagram is embedded in the section listed; each image has a spec and optional placeholder path.

### Diagrams

| # | Title | Section | Purpose |
|---|--------|---------|---------|
| 1 | Breakpoint bands and content width | Breakpoint and scaling strategy | Show viewport ranges and content width/padding behaviour (max-w-*, px-*). |
| 2 | Design token flow | Design tokens (extend only) | Single source of truth (globals.css) to Tailwind to components; future tokens extend only. |
| 3 | App layout and component hierarchy | Component and page inventory | Where scaling touches the tree: layout to main to Container/Section to page types. |
| 4 | Phase dependency | Priority order and dependencies | Why we do layout to chrome to homepage to flows to rest to UI to final. |
| 5 | Per-phase execution loop | Per-phase execution | Scope to checklist to regression to done gate; no scope creep. |
| 6 | Testing flow | Testing and QA | After each phase: test at 320px and 1280px to log to fix to next phase. |
| 7 | Layout safety checks | Risks and mitigations | Decision tree: fixed width, overflow, touch target, body text to safe or review. |
| 8 | Phase timeline | Phased rollout summary | One-page overview of Phase 0 through 8 in order. |

### Images (specs only; add assets when ready)

| # | Title | Section | Purpose | Placeholder path |
|---|--------|---------|---------|-------------------|
| 1 | Breakpoint behavior (content width) | Breakpoint and scaling strategy | Visual anchor for responsive content width at 320 / 768 / 1280. | `docs/images/ui-scaling-breakpoints.png` |
| 2 | Viewport test matrix | Testing and QA | Checklist at a glance; optional DevTools screenshot. | Table in doc; optional screenshot. |
| 3 | Touch target (44x44px) | Breakpoint strategy or Risks | Unambiguous touch target size. | `docs/images/ui-scaling-touch-target.png` |
| 4 | Before/after or problem example | Risks and mitigations | Bad vs good example (optional). | `docs/images/ui-scaling-before-after.png` |

---

*Next step: when ready to implement, start with Phase 0 (confirm breakpoint doc and optional token tweaks), then Phase 1 (Container and Section).*
