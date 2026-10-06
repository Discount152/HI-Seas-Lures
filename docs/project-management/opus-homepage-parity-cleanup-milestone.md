# Opus Milestone Run: Homepage Parity Cleanup

## Objective

Bring the Opus-built editorial homepage into functional and visual parity with the approved `storefront-home.html` reference, without reopening the full redesign or breaking existing storefront/back-office behavior.

Reference source of truth:

`F:\Frameworks\Daymark\Open_Design\ec767bae-4a26-472a-b8d6-2a5826d78da7\storefront-home.html`

Reference screenshots:

`F:\Frameworks\Daymark\Open_Design\ec767bae-4a26-472a-b8d6-2a5826d78da7\storefront-home-full.png`

`F:\Frameworks\Daymark\Open_Design\ec767bae-4a26-472a-b8d6-2a5826d78da7\storefront-home-hero.png`

## Current Implementation Facts

The current homepage is already isolated under:

- `storefront/src/app/page.tsx`
- `storefront/src/features/home/editorial/EditorialHeader.tsx`
- `storefront/src/features/home/editorial/EditorialHome.tsx`
- `storefront/src/features/home/editorial/EditorialFooter.tsx`
- `storefront/src/features/home/editorial/cards.tsx`
- `storefront/src/features/home/editorial/PhotoSlot.tsx`
- `storefront/src/features/home/home-ref.css`

Do not replace this with a different architecture unless a blocker is proven. This milestone should clean up the existing editorial implementation.

The Current Pour and Latest Pour sections already exist in `EditorialHome.tsx`; they are currently hidden when product arrays are empty. Diagnose the data and visibility behavior before recreating those sections.

The `logo` site image slot already exists in `packages/api/src/data/site-image-slots.ts` and is exposed in BO content/image management. The editorial header currently renders a hardcoded `HI` mark and text lockup instead of using that slot.

## Non-Goals

- Do not redesign the homepage again.
- Do not iframe or statically paste the HTML reference.
- Do not break cart, search, account, wishlist, newsletter, or BO content/image management.
- Do not delete unrelated Cursor/Codex/Opus changes.
- Do not move back office routes out of `/bo`.
- Do not declare product-owner acceptance. Technical completion is not visual acceptance.

## Required Fixes

### 1. Desktop and QHD Scaling

Problem: At 1920x1080 and 2560x1440 the homepage has too much empty space around sections.

Fix requirements:

- Audit `home-ref.css` for excessive `min-height`, `padding`, `gap`, `margin`, and clamp caps.
- Keep the editorial rhythm from the HTML reference, but reduce empty space at common desktop sizes.
- Pay special attention to:
  - `.storefront-home-ref .hero`
  - `.storefront-home-ref .hero-grid`
  - `.storefront-home-ref .sec`
  - `.storefront-home-ref .sec-open`
  - `.storefront-home-ref .field`
  - `.storefront-home-ref .news`
  - footer spacing
- Do not fix whitespace by removing required sections.
- Verify at:
  - 1366x768
  - 1920x1080
  - 2560x1440
  - mobile width around 390x844

Acceptance:

- The page no longer feels sparse on 1080p and QHD.
- No section text, cards, buttons, or nav items overlap.
- The page still resembles `storefront-home.html`, not the older reef/Conquer design.

### 2. Header Logo Must Use Back Office Logo Slot

Problem: The editorial header hardcodes the `HI` mark and text instead of pulling the logo from BO.

Fix requirements:

- Use `useSiteImages()` in `EditorialHeader.tsx`.
- Read `getSiteImageUrl("logo")`.
- Render the BO logo image when available.
- Preserve the current text/mark only as a fallback when the `logo` slot is empty.
- Respect object position if useful, but do not distort the logo.
- Add CSS for `.brandmk img` or a dedicated logo class.

Acceptance:

- Updating the `logo` slot in BO changes the storefront header logo.
- The logo remains legible on transparent and solid header states.
- The header does not jump when the image hydrates.

### 3. Hero Scroll Cue Animation

Problem: The `Scroll` cue near the bottom of the hero does not animate like the HTML reference.

Fix requirements:

- Compare the reference `storefront-home.html` scroll cue CSS and current `home-ref.css`.
- Restore the `shr-tide` animation behavior.
- Ensure no global reset, reduced-motion handling, or parent transform is suppressing the animation.
- Keep reduced-motion users respected.

Acceptance:

- The vertical line visibly animates in normal motion mode.
- Animation stops under `prefers-reduced-motion: reduce`.
- No dev overlay or browser warning is introduced.

### 4. Restore The Current Pour Section

Problem: The entire Current Pour section is missing.

Current code:

- `EditorialHome.tsx` computes `currentPour` from `data?.featured`, `data?.highlights_new`, and `data?.highlights_limited`.
- The section renders only when `currentPour.length > 0`.

Fix requirements:

- First inspect `/p/api/home` and confirm whether product arrays are empty or the UI mapping is wrong.
- If products exist in BO/storefront but `/p/api/home` returns empty arrays, fix the API/query/publication filter rather than hardcoding cards.
- If `/p/api/home` has products, fix the frontend selection/render path.
- Render the reference structure:
  - 1 feature card
  - up to 2 mini cards
  - section heading and shop link from BO copy keys
- Keep product cards linked to `/products/{slug}`.
- Use real product data for name, image, description, price, limited/new/sold-out states.
- If there are genuinely no publishable products, leave a clear technical note in the milestone summary explaining why the section is hidden.

Acceptance:

- Current Pour appears whenever at least one publishable homepage product exists.
- No static placeholder product names remain visible in production.
- Missing product imagery uses the existing `PhotoSlot` fallback behavior.

### 5. Restore Latest Pour Section

Problem: The entire Latest Pour section is missing.

Current code:

- `EditorialHome.tsx` computes `latestPour` from `data?.highlights_new`, `data?.featured`, and `data?.highlights_best_sellers`.
- The section renders only when `latestPour.length > 0`.

Fix requirements:

- Use the same API/data diagnosis as Current Pour.
- Render the reference horizontal rail when product data exists.
- Prefer at least 3 publishable products for visual parity, but render available products if the product owner has fewer products published during development.
- Preserve rail scroll behavior and card aspect ratios.

Acceptance:

- Latest Pour appears with real product cards when products exist.
- Rail cards link to `/products/{slug}`.
- The section does not disappear because of an incorrect data bucket choice.

### 6. Profile Popout Button Text Contrast

Problem: Button/link text in the profile/account popout disappears against the modal background.

Likely file:

`storefront/src/components/navbar/NavbarUserMenu.tsx`

Fix requirements:

- Fix text color for authenticated links, unauthenticated links, login button, logout button, hover states, disabled states, and errors.
- Prefer a durable component-level style fix, not a homepage-only hack.
- Ensure the menu remains readable both inside `.storefront-home-ref` and on non-homepage storefront pages.

Acceptance:

- All account popout text/buttons are readable against the background.
- Hover/focus states remain readable.
- Login and logout still work.

### 7. Limited Drops Link In Header Nav

Problem: Limited Drops is only linked in the footer.

Fix requirements:

- Add a primary nav item for Limited Drops in `EditorialHeader.tsx`.
- Use BO copy keys if available:
  - `nav.limited` or `nav.limited_drops`
  - route `/limited`
- Include it in desktop nav and mobile menu.
- Keep the footer link too.

Acceptance:

- Header nav includes a visible Limited Drops/Limited link on desktop.
- Mobile menu includes the same destination.
- Route is `/limited`.

## Preferred Fix Order

1. Header/nav fixes:
   - BO logo slot
   - Limited Drops link
   - profile popout contrast
2. Product section recovery:
   - diagnose home API response
   - restore Current Pour
   - restore Latest Pour
3. Hero scroll cue animation.
4. Desktop/QHD scaling pass.

Reason: spacing should be tuned after the missing sections are restored.

## Verification Checklist

Before build:

- Stop stale dev servers on ports used by this app.
- Do not run `next build` while a Next dev server is actively writing `.next`.

Commands:

```powershell
pnpm.cmd --dir storefront build
```

Browser verification:

- Start a clean dev server on an unused port.
- Compare the homepage to `storefront-home-full.png` and `storefront-home-hero.png`.
- Inspect:
  - 1366x768
  - 1920x1080
  - 2560x1440
  - mobile around 390x844

Functional checks:

- Header logo uses BO `logo` image slot when present.
- Search still opens and functions.
- Account popout text is readable.
- Cart icon opens the existing cart drawer.
- Wishlist/account links still route correctly.
- Limited Drops appears in desktop and mobile nav.
- Current Pour and Latest Pour appear when homepage product data exists.
- Newsletter submit still calls the existing newsletter API.
- No browser console errors.
- No raw/unstyled homepage collapse.

## Required Milestone Summary

At the end, report:

- Files changed.
- Whether `/p/api/home` returned product data during verification.
- Whether Current Pour and Latest Pour rendered, and why if either did not.
- Build result.
- Browser viewport checks completed.
- Any remaining product-owner visual review items.

Use this stop signal:

`CODEX_REVIEW_PASSED_WITH_PRODUCT_OWNER_REVIEW_REQUIRED`

Do not claim final customer-visible acceptance.

## Paste Prompt For Opus

You are working in `D:\Dev\HI-Seas-Lures`.

Run the milestone described in:

`docs/project-management/opus-homepage-parity-cleanup-milestone.md`

This is a parity cleanup of the existing editorial homepage implementation, not a redesign. Fix the seven issues listed in the milestone, in the preferred order. Preserve the current editorial homepage architecture under `storefront/src/features/home/editorial` and `storefront/src/features/home/home-ref.css` unless you prove a blocker.

Use the reference HTML and screenshots as the visual source of truth:

`F:\Frameworks\Daymark\Open_Design\ec767bae-4a26-472a-b8d6-2a5826d78da7\storefront-home.html`

`F:\Frameworks\Daymark\Open_Design\ec767bae-4a26-472a-b8d6-2a5826d78da7\storefront-home-full.png`

`F:\Frameworks\Daymark\Open_Design\ec767bae-4a26-472a-b8d6-2a5826d78da7\storefront-home-hero.png`

Do not hardcode production product cards. Diagnose `/p/api/home` and fix the data/visibility path for Current Pour and Latest Pour. Do not remove cart/search/account/newsletter/back-office functionality. Verify with `pnpm.cmd --dir storefront build` and browser checks at 1366x768, 1920x1080, 2560x1440, and mobile.

End with the required milestone summary and the stop signal:

`CODEX_REVIEW_PASSED_WITH_PRODUCT_OWNER_REVIEW_REQUIRED`
