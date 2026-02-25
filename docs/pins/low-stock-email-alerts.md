# Pin: Low-Stock Email Alerts

**Status:** Deferred — set up when you have a business email domain.

## What it would do

When inventory drops below reorder point, the cron job sends emails to configured addresses (e.g. ops@yourdomain.com) via Resend.

## What you need

- Business email domain (e.g. yourdomain.com)
- Resend account and API key
- `.dev.vars` / production secrets:
  - `LOW_STOCK_ALERT_EMAIL` — comma-separated recipient emails
  - `RESEND_API_KEY` — from Resend dashboard
  - `LOW_STOCK_FROM_EMAIL` — e.g. `Alerts <alerts@yourdomain.com>`

## Where it's documented

- `packages/api/ENV.md` — env vars
- `packages/api/.dev.vars.example` — placeholders
- `packages/api/src/jobs/low-stock-alerts.ts` — implementation

## Next step

When you have a domain: sign up at resend.com, add the three env vars, and the existing cron job will start sending emails.

---

*Created as a pin so you can find this when you "look at your pins".*
