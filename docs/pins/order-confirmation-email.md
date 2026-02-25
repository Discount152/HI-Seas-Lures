# Pin: Order Confirmation Email

**Status:** Deferred — for later implementation.

## What it would do

Send an email to the customer when an order is successfully paid (after `payment_intent.succeeded` webhook). Email would include order summary, items, totals, shipping address.

## Where it would be implemented

- `packages/api/src/handlers/stripe-webhook.ts` — after updating order status to "paid"
- Requires: email service (Resend, SendGrid, Postmark, or Cloudflare Email Workers)
- Template: order confirmation HTML/text

## Next step

1. Choose email provider
2. Add env vars (email API key)
3. Create email template
4. Call send from webhook after status update

---

*Created as a pin so you can find this when you "look at your pins".*
