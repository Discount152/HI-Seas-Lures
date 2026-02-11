# Storefront UI and layout update 2/9/26 — v3

**Scope:** cumulative changes implemented during the last 6 hours (immediately following v2). This document is the single source of truth for the current state of the homepage experience and associated navigation tweaks. Keep it handy for QA, engineering handoff, or fast rollback.

**Stack (unchanged):** Next.js 16 • React 19 • Tailwind CSS v4 • TypeScript  
**Repository:** `Hi Seas Lures` → branch `react-migration`

---

## Executive summary

1. **Full-width layout** — The entire homepage now spans edge to edge (no centered max-width wrapper). This change affects hero, highlight row, feature modules, and footer spacing.
2. **Hero revamp** — Headline/CTA block is centered, pushed lower in the frame, and the overall hero height increased to allow more breathing room before the next section. Buttons received a bold white outline to stand out on the underwater photography.
3. **New Highlights row** — Three feature cards (“New Arrivals”, “Limited Drops”, “Best Sellers”) added below the hero, including a modal-triggering CTA for limited-drop alerts. Cards now have higher contrast (slate background + stronger shadow) and left/right padding that matches the inter-card gutters.
4. **Navigation refinements** — Logo pinned left with consistent padding, nav links perfectly centered regardless of viewport, and the search/profile/cart controls pinned right with matching padding. Sliding search field now opens to the left of the icon to avoid overlap.
5. **Supporting views** — Placeholder routes created for `/shop/new` and `/shop/best-sellers` to support the new highlights.
6. **Trust bar + featured sections** — Copy updated, shadows and spacing refined, and all sections now respect the new full-bleed rhythm.

Everything is committed to source; rollback is trivial via Git (see “Reverting” section).

---

## Files added / touched

| File | Purpose |
|------|---------|
| `storefront/src/app/layout.tsx` | Removed max-width container on `<main>`, applied global white background |
| `storefront/src/app/page.tsx` | Swapped in new feature modules for hero, highlights row, newsletter, etc. |
| `storefront/src/features/home/Hero.tsx` | Reworked layout, padding, positioning, button styling |
| `storefront/src/features/home/HighlightsRow.tsx` *(new)* | Implements three highlight cards + modal |
| `storefront/src/features/home/TrustBar.tsx` | Updated copy and typography, removed emojis, adjusted layout |
| `storefront/src/features/home/FeaturedProducts.tsx` | Full-width layout, updated spacing |
| `storefront/src/features/home/ValueSection.tsx` | Full-width layout, spacing updates |
| `storefront/src/features/home/Newsletter.tsx` | Full-width layout |
| `storefront/src/components/Navbar.tsx` | Logo/icon alignment, centered nav, search input positioning |
| `storefront/src/app/shop/new/page.tsx` *(new)* | Placeholder route for “New Arrivals” |
| `storefront/src/app/shop/best-sellers/page.tsx` *(new)* | Placeholder route for “Best Sellers” |
| `storefront/src/features/home/index.ts` | New export for `HighlightsRow` |
| `docs/sprints/Storefront-UI-and-layout-update-2-9-26v3.md` *(this handoff)* |

---

## 1. Layout updates

- `app/layout.tsx` now renders `<main>` with `className="pt-0 pb-8 bg-white text-slate-900"`.  
- All downstream sections were adjusted to use their own horizontal padding (usually `px-6`) so they align consistently with other content (e.g. highlights row).
- The footer was already full-width; no changes required beyond what was done in v2.

**Impact:** Content is no longer constrained to 1200–1400px. Verify that any future sections handle wide monitors gracefully; use `max-w-*` wrappers when necessary for readability.

---

## 2. Hero section

- Headline, paragraph, and CTAs remain the same copy but are vertically offset using `mt-24 md:mt-36` to “sink” them over the hero image.
- Additional section padding (`pb-48 md:pb-72`) creates negative space so the hero reads as a full vignette before the highlights row.
- Buttons now use `rounded-full border-2 border-white`; the primary CTA fills with white, the secondary stays transparent, both with white stroke.
- Background overlay simplified to a single gradient (`bg-gradient-to-b from-black/60 via-black/35 to-black/80`) for smoother fade into content.
- Section remains `relative` with `overflow-hidden`, preserving existing overlay classes and image positioning.

**Validation**: Ensure the hero still renders flush to the top (no black bar). Any future edits should retain `pt-24` spacing so the nav/logo stack stays balanced.

---

## 3. Highlights row (new feature)

- New module `storefront/src/features/home/HighlightsRow.tsx` renders three promotional cards.
  - **New Arrivals** → hero image, links to `/shop/new`, CTA “Shop Now”.
  - **Limited Drops** → hero image, links to `/limited`, CTA “Sign up for alerts” opens a modal (email + phone fields).
  - **Best Sellers** → hero image, links to `/shop/best-sellers`, CTA “See Top 10”.
- Cards adopt `bg-slate-100` with subtle white border and deeper shadow (`shadow-[0_30px_80px_-30px_rgba(15,23,42,0.45)]`) for contrast against the white section background.
- Horizontal padding on the section (`px-6`) matches the 24px internal gaps so outer gutters equal inner spacing.
- Modal is controlled by local state; currently a static form awaiting integration with marketing tools.

**Support routes**: `app/shop/new/page.tsx` and `app/shop/best-sellers/page.tsx` created as placeholders to avoid 404s and describe upcoming requirements.

---

## 4. Navigation refinements

- Logo overlay now sits in a `px-6` container, aligning with page padding. Positioning remains absolute above the nav bar.
- Desktop nav links are centered on the viewport via `absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2`.
- Right-side icon group (search/profile/cart) has `pr-6`, mirroring the left padding around the logo.
- Search flyout form renders at `right-full` with `mr-3` so the field no longer covers the search icon.
- Mobile navigation unchanged except the hamburger/cart maintain `ml-auto` to stay right-aligned.

**Reminder**: Header retains `top-[50px] md:top-[74px]` offsets so nav links align with the logo’s vertical midpoint.

---

## 5. Trust bar copy and layout

- Copy updated to:
  - `FREE SHIPPING OVER $50`
  - `SECURE CHECKOUT`
  - `SATISFACTION GUARANTEED`
  - `30-DAY RETURNS`
- Icons removed; typography now uppercase with tracking `tracking-[0.2em]`.
- Section framed with `border-y border-slate-200` to separate adjacent white sections.

---

## 6. Featured products

- Section embraces the new full-width layout (`px-6` on container). Headline/CTA row uses responsive flex to align button on desktop.
- Product grid still slices top three featured products and gracefully returns `null` if none exist.
- CTA remains “View full catalog”; future enhancements can add filters or carousels without reworking the layout.

---

## 7. Value section & Newsletter

- Both sections updated to use explicit horizontal padding (`px-6`) and rely on full-width backgrounds.
- Value section retains dark styling (`bg-slate-950`) with two-column layout at `md+`. Newsletter remains centered on white with stacked inputs.
- No copy changes; adjustments are purely spatial to match the rest of the page.

---

## 8. Outstanding considerations

- **Limited Drops modal**: lacks submission handler, validation, focus trap, and escape key support. Add when wiring to backend.
- **Imagery**: Highlights row pulls from `djangoMediaUrl` assets. Confirm final production hosting and CDN strategy.
- **Accessibility**: When modal opens, background is visually dimmed but not scroll-locked; evaluate adding `overflow-hidden` on `body`.
- **Performance**: All assets currently static. When integrating with live data, consider Next/Image and `loading="lazy"`.

---

## 9. Reverting

1. Run `git status` to confirm file list matches “Files added / touched” above.
2. To back out individual changes, use `git checkout -- <path>` (or `git restore <path>`).
3. To roll back the entire session, identify the pre-session commit and `git reset --hard <commit>` (only if no newer work depends on v3).
4. Alternatively, branch: `git switch -c homepage-pre-v3` before experimenting so you can compare easily.

Always confirm with the team before hard resets on shared branches.

---

## 10. QA checklist

- [ ] Hero loads flush at top, no black bar.
- [ ] Buttons show white outlines and have accessible contrast states.
- [ ] Highlights cards align edge-to-edge with consistent outer padding.
- [ ] Limited Drops modal opens/closes cleanly and keeps content beneath visible but dimmed.
- [ ] Nav links remain centered at all widths; search flyout no longer overlaps icon.
- [ ] `/shop/new` and `/shop/best-sellers` render placeholder copy (no 404).
- [ ] Trust bar copy is correct and legible on mobile and desktop.

Keep this document updated for any subsequent tweaks—if further changes occur, increment to `v4`.

