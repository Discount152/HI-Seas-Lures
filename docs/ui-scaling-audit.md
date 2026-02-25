# UI Scaling Audit

**Date:** 2025-02-24  
**Reference:** [ui-scaling-roadmap.md](./ui-scaling-roadmap.md)

This audit checks the storefront against the roadmap’s breakpoints, touch targets, layout primitives, and chrome. Manual testing at 320px and 1280px is still required; this doc records code-level findings.

---

## Phase 1 — Layout primitives (Container, Section)

| Check | Status | Notes |
|-------|--------|--------|
| Container content width | ✅ | `max-w-6xl 2xl:max-w-7xl`; horizontal padding via `--container-padding-x: clamp(1rem, 4vw, 1.5rem)` in globals.css |
| Section vertical padding | ✅ | Uses `--section-padding-y-default` (fluid) and SIZE_MAP (compact, dense, default, feature) |
| No fixed widths causing overflow | ✅ | Container uses max-width and fluid padding; no min-width that would force horizontal scroll |
| Breakpoint reference | ✅ | Roadmap documents Tailwind defaults (sm 640, md 768, lg 1024, xl 1280, 2xl 1536); globals.css points to roadmap |

**Verdict:** Phase 1 compliant. Container and Section are the single source for content width and vertical rhythm.

---

## Phase 2 — Chrome (Navbar, Footer, CartDrawer)

| Component | Touch targets (≥44px) | Overflow / layout | Notes |
|-----------|----------------------|-------------------|--------|
| **Navbar** | ✅ Desktop nav links `min-h-[44px]`; mobile hamburger/cart `min-h-[44px] min-w-[44px]`; mobile menu links `min-h-[44px]` | ✅ No fixed widths; nav is full-width with padding | Language toggle removed (no longer in scope). |
| **Footer** | ✅ Section links and Privacy/Terms/Support use `min-h-[44px]`; social icons `min-h-[44px] min-w-[44px]` | ✅ Uses `<Container>`; grid `sm:grid-cols-3`, `md:grid-cols-[2fr_3fr]` | Consistent with layout primitives. |
| **CartDrawer** | ✅ Close button `min-h-[44px] min-w-[44px]`; CartItem quantity +/- and remove `min-h-[44px] min-w-[44px]`; primary actions use Button (md) | ✅ `w-full sm:w-96`; `overflow-y-auto` on items; no horizontal scroll | Z-index: backdrop 60, drawer 70. |

**Verdict:** Phase 2 compliant. Chrome meets touch-target and layout rules.

---

## Phase 3–6 — Homepage, shopping, builder, remaining pages

- **Home:** Hero, TrustBar, ValueSection, FeaturedProducts, etc. use Container/Section or full-bleed with responsive typography (`text-4xl sm:text-5xl lg:text-6xl`, `text-base sm:text-lg`). TrustBar grid `grid-cols-2 sm:grid-cols-4`.
- **Shopping (PLP/PDP, cart, checkout):** Use Container, Section, and shared components; forms use adequate padding and inputs.
- **Builder:** BuilderPage and steps use responsive grids and Container; BundleResultsPage uses PageHeroBand with slot.
- **Account and other:** Login, signup, profile, returns, etc. use PageStateWithHero or PageHeroBand with slot; layout follows same patterns.

**Recommendation:** Run a manual pass at **320px** and **1280px** on: Home → Shop → Product → Cart → Checkout, Builder flow, and Account login/profile. Check for horizontal scroll, readable body text (~16px), and that all primary actions are tappable.

---

## Design tokens (globals.css)

| Token | Purpose |
|-------|---------|
| `--container-padding-x` | Fluid horizontal padding (clamp 1rem–1.5rem) |
| `--section-padding-y-default` | Fluid section vertical padding (clamp 5rem–7rem) |
| `--brand-indigo`, `--brand-teal` | Brand colours (unchanged) |
| `--radius-*`, `--shadow-*` | Radii and shadows (unchanged) |
| `--font-sans` | Inter via @theme (unchanged) |

Breakpoints are not expressed as CSS variables; the roadmap is the single reference (Tailwind defaults).

---

## Gaps and follow-ups

1. **Body text minimum:** Roadmap recommends body text at least 16px on mobile. Most body copy uses `text-sm` or `text-base`; confirm no critical body text is below 16px at 320px.
2. **Fluid typography:** Headings use breakpoint-based classes (e.g. `text-3xl sm:text-4xl lg:text-5xl`) rather than fluid `clamp()`. Roadmap leaves fluid type optional; current approach is valid.
3. **Builder / checkout forms:** Roadmap calls out form density and touch targets. CartDrawer and CartItem already use 44px targets; CheckoutForm and builder steps should be spot-checked at 320px.
4. **Screenshot / regression:** Roadmap suggests viewport test matrix and optional screenshots at 320, 768, 1280. Consider adding a short QA checklist (e.g. in Notion or a `docs/qa-viewports.md`) and optional screenshot capture for releases.

---

## Summary

- **Layout (Phase 1):** Compliant; Container and Section use fluid tokens and documented breakpoints.
- **Chrome (Phase 2):** Compliant; Navbar, Footer, and CartDrawer meet touch-target and layout rules.
- **Phases 3–8:** Code structure and class usage align with the roadmap; manual viewport testing is still required for exit criteria.

Next step: run the critical path at 320px and 1280px, log any issues, and fix before treating the scaling work as complete.
