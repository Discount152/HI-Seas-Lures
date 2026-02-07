# Homepage Mock — Agreed Changes Summary

Reference for implementation. All items below are approved; implement when ready.

---

## 2.1 Navigation & Logo

- **Logo:** Replace the current placeholder with the **provided logo image** (“All Seas Lures” — white script + fishing lure on black). Do **not** use “AIRUPT”. **Implementation:** Place your logo file at `store/static/store/images/logo.png`; the template uses it with a text fallback “All Seas Lures” if the image fails to load.
- **Limited:** Add a **top-level “Limited”** link in the main nav (same level as Home, Shop, Contact, Stories), linking to `/limited`.
- **About:** Keep the “About” link where it is; do not remove or reorder it.

---

## 2.2 Hero

- **Remove** the “Shop Bestsellers” button. Hero has **one CTA only:** “Start the Builder.”
- **Leave** “Start the Builder” as-is (gradient, link to `#builder`).
- Limited Drop card tweaks (below) are approved, including image placeholders.

---

## 2.3 Sidebar (Right Column)

**Limited Drop card (top card):**

- Title: “Limited Drop” (or “-Limited Drop-” per mock).
- Subtitle: “LIVE NOW - ONLY 5 DAYS LEFT!” (or “Live now · only 5 days left” — match mock style).
- **New:** Place a **small lure image** (or placeholder) **between** the subtitle and the gradient “SHOP LIMITED DROP” button. Order: title → subtitle → **small lure image** → gradient button.
- CTA: “SHOP LIMITED DROP” with `btn-grad`, link to `/limited`.

**Shipping card (bottom card):**

- **Keep** only: “Free shipping over $50” at the **top** of the card (or use `{{ free_shipping_threshold_formatted|default:"€50.00" }}` if staying dynamic).
- **Remove** all other text from this card (e.g. “Ships with PostNL”, price lines, etc.).
- **Second CTA:** The button in this card should say **“SHOP BUNDLES”** (not “SHOP LIMITED DROP”). Style and link (e.g. gradient or solid, link to `/shop` or a bundles/coming-soon URL) per design.

---

## 2.4 Builder Section

All previously discussed builder changes are **approved**:

- Uppercase heading(s), e.g. “WHERE DO YOU FISH?”.
- **Card-style options** with imagery: large cards for Freshwater/Saltwater and for Target species (and optional Depth & Current).
- **Third step “Depth & Current”** with three options: Shallow/Slow, Mid/Steady, Deep/Fast (with images and optional star ratings).
- “VIEW RECOMMENDED BAITS” remains gradient; IDs and `data-shop-base` preserved for JS.

---

## 2.5 Shop by Shape

All previously discussed Shop by Shape changes are **approved**:

- Uppercase “SHOP BY SHAPE”; filter chips; 6-column grid on desktop.
- Shape cards: image per shape, name, tagline/micro-tags, “30+ colors”, star rating, color swatches, “CHOOSE COLOR >” (solid button).
- **Note for you:** Provide **placeholder images for the 6 shapes** (Curly Tail Grub, Bloodworm, Silverfish, Shrimp, Paddletail, Crab) for the card images. These will be swapped in when ready.

---

## 2.6 Stories from the Water

No change. Current section (heading + 6-tile grid) is good; replace placeholders with real UGC images when available.

---

## 2.7 Hero Banner & Placeholder Images

- **Hero banner:** Keep the **current banner image** for now; you will replace it later.
- **Note — placeholder images you will need to replace later:**
  - **Hero:** Banner image (replace when ready).
  - **Sidebar — Limited Drop card:** Small lure image(s) between subtitle and “SHOP LIMITED DROP” button.
  - **Builder:** Images for (1) Freshwater, (2) Saltwater, (3) Perch, (4) Zander, (5) Pike, (6) Shallow/Slow, (7) Mid/Steady, (8) Deep/Fast (if Depth & Current is implemented).
  - **Shop by Shape:** One image per shape (6 total): Curly Tail Grub, Bloodworm, Silverfish, Shrimp, Paddletail, Crab.
  - **Stories from the Water:** 6 UGC-style images (people with fish).

Use this list when you prepare or request assets for the site.

---

## Quick Checklist (for implementation)

| # | Item | Status |
|---|------|--------|
| 2.1 | Logo: use provided image, not AIRUPT | Approved |
| 2.1 | Add top-level “Limited” nav link | Approved |
| 2.1 | Keep “About” link where it is | Approved |
| 2.2 | Remove “Shop Bestsellers”; keep only “Start the Builder” | Approved |
| 2.3 | Limited Drop card: add small lure image between subtitle and gradient button | Approved |
| 2.3 | Shipping card: only “Free shipping over $50” at top; remove other text | Approved |
| 2.3 | Shipping card: second button label = “SHOP BUNDLES” | Approved |
| 2.4 | Builder: card-style options, Depth & Current, imagery, uppercase | Approved |
| 2.5 | Shop by Shape: 6-col grid, images, stars, “CHOOSE COLOR >” | Approved |
| 2.5 | **You:** Provide placeholder images for 6 shapes | Note |
| 2.6 | Stories: no change | Approved |
| 2.7 | Keep current hero banner; **You:** replace all other placeholders per list above | Note |
