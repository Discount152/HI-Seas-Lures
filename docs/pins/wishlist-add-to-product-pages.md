# Pin: Add to Wishlist on Product Pages

**Status:** Deferred — for later implementation.

## What it would do

Add an "Add to wishlist" button/icon on product detail pages (PDP) and product cards so users can save products they like. The wishlist API (`/api/wishlist/add/:id/`, `/api/wishlist/remove/:id/`) already exists; the storefront just needs the UI.

## Where it's documented

- `storefront/src/app/account/wishlist/page.tsx` — wishlist page exists; shows "Save products you like by clicking the heart on any product" but no heart exists yet
- `storefront/src/lib/api.ts` — `addToWishlist(productId)`, `removeFromWishlist(productId)` already exported
- `packages/api/src/handlers/wishlist.ts` — backend handlers ready

## Next step

Add a heart/wishlist button to:
1. Product detail page (`storefront/src/app/products/[slug]/page.tsx`)
2. Product cards (e.g. `ProductCard`, `LimitedProductCard`, `BundleProductCard`) — optional, for quick-add from PLP

Consider feature flag `feature_flags.wishlist` if rollout is gradual.

---

*Created as a pin so you can find this when you "look at your pins".*
