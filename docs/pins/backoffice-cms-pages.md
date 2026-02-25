# Pin: Back Office CMS for Static/CMS Pages

**Status:** Deferred — for later implementation.

## What it would do

Add back office (admin) UI to edit content for:

- **Help** — `/help`
- **Contact** — `/contact`
- **Stories** — `/stories`
- **About us** — `/about`
- **Blog** — `/blog` (posts may already have an editor; verify)

Currently these pages are likely hardcoded or use static content. Admins need a way to edit headings, body copy, and structured content without deploying code.

## Where it's documented

- `storefront/src/app/help/page.tsx`
- `storefront/src/app/contact/page.tsx`
- `storefront/src/app/stories/page.tsx`
- `storefront/src/app/about/page.tsx`
- `storefront/src/app/blog/` — blog list and detail
- Back office app — dashboard / admin routes

## Next step

1. Define a CMS schema (e.g. page slug, sections, blocks) or use existing `storefront_copy` / similar.
2. Add API endpoints for CRUD of CMS pages.
3. Add back office UI (forms, rich text if needed) to edit these pages.
4. Wire storefront to fetch CMS content instead of hardcoded copy.

---

*Created as a pin so you can find this when you "look at your pins".*
