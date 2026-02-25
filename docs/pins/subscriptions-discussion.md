# Pin: Subscriptions — Function and Behavior

**Status:** Needs discussion — clarify purpose before implementation.

## What it is (current)

- API endpoints exist: `GET /api/subscriptions/`, `POST /api/subscriptions/create/`
- Storefront has `/account/subscriptions` page
- Products can have `is_subscription` flag
- Schema supports subscription records (product, quantity, status, period)

## Open questions

1. **What is a subscription?** Recurring order? Pre-order for limited drops? Membership tier?
2. **How does it integrate with Stripe?** Stripe Subscriptions? Manual renewal?
3. **What triggers renewal?** Cron? Webhook? Manual?
4. **What does the customer see?** Manage/cancel? Change quantity? Pause?
5. **B2B vs B2C?** Different behavior for wholesale vs retail?

## Where it's documented

- `packages/api/src/handlers/subscriptions.ts`
- `storefront/src/app/account/subscriptions/page.tsx`
- Product schema: `is_subscription` field

## Next step

Schedule a discussion to define:
- Subscription lifecycle
- Stripe integration approach
- UI/UX for managing subscriptions

---

*Created as a pin so you can find this when you "look at your pins".*
