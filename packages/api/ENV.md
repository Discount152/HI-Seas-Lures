# API Environment Variables

Set via `wrangler secret put <NAME>` for production, or in `.dev.vars` for local (`wrangler dev`).

## Required

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Neon Postgres connection string (`postgresql://...?sslmode=require`) |
| `AUTH_SECRET` | Shared secret for JWT signing (min 32 chars) |

## CORS

| Variable | Default | Description |
|----------|---------|-------------|
| `CORS_ORIGINS` | `http://localhost:3000,http://localhost:3001` | Comma-separated allowed origins |

## Store / Checkout

| Variable | Description |
|----------|-------------|
| `STRIPE_SECRET_KEY` | Stripe API key (sk_test_... or sk_live_...) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret (whsec_...) |
| `ALLOW_ADD_OUT_OF_STOCK` | Set to `true` to allow add-to-cart when out of stock (dev/testing) |

## Cron Jobs (optional)

| Variable | Description |
|----------|-------------|
| `CRON_SECRET` | Secret for manual cron triggers (`X-Cron-Secret` or `Authorization: Bearer`) |
| `LOW_STOCK_ALERT_EMAIL` | Comma-separated emails for low-stock alerts |
| `RESEND_API_KEY` | Resend API key for sending emails |
| `LOW_STOCK_FROM_EMAIL` | From address (e.g. `Alerts <alerts@yourdomain.com>`) |

## R2

Product images and documents use R2 bucket `hi-seas-lures` (bound as `R2_BUCKET` in wrangler.toml).

## Local development

Copy `.dev.vars.example` to `.dev.vars` and fill in values.
