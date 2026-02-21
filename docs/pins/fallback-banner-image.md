# Pin: Default fallback image for product page banner

**Reminder:** Check your pins when you have time — this is one of them.

## Task (for later)

Upload and wire up a **default fallback image** for the product page banner.

- **Where it’s used:** Storefront product detail page (`/products/[slug]`). When a product has no primary or gallery images, the banner uses a fallback.
- **Current fallback:** `/images/shop-hero.png` (static asset in the storefront).
- **What to do:** Replace or update that asset with your chosen default banner image (e.g. brand hero or generic product placeholder), then ensure the path in code still points to it.

**Code reference:** `storefront/src/app/products/[slug]/page.tsx` — the `bannerImageSrc` logic falls back to `"/images/shop-hero.png"`. Change that path if you move or rename the asset.

---

*Created as a pin so you can find this when you “look at your pins”.*
