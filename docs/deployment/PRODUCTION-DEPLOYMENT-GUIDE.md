# Production Deployment Guide

Everything you need to take HI Seas Lures live. Follow each step in order. Do not skip ahead.

Your project has **three pieces** that need to go live:

| Piece | What it is | Where it runs |
|-------|-----------|---------------|
| **API** | The backend — handles products, cart, checkout, orders | Cloudflare Workers |
| **Storefront** | The customer website — shop, browse, buy | Cloudflare Workers (via OpenNext) |
| **Backoffice** | The staff dashboard — manage orders, products, inventory | Cloudflare Workers (via OpenNext) |

---

## Before You Start

Make sure you have:

- [ ] A **Cloudflare account** (free plan works)
- [ ] A **Neon** database with your production data (or empty for first deploy)
- [ ] A **Stripe account** (test mode is fine to start)
- [ ] **PowerShell** open on your computer
- [ ] Your code at `D:\Dev\HI-Seas-Lures`

---

## Step 1 — Open PowerShell and go to the API folder

Every command in Steps 2–7 runs from the API folder. Open PowerShell and type:

```
cd D:\Dev\HI-Seas-Lures\packages\api
```

You should see `PS D:\Dev\HI-Seas-Lures\packages\api>` in your terminal. Leave this window open.

---

## Step 2 — Give your API its secrets

Your API needs private values (database password, Stripe key, etc.) to function. You store them in Cloudflare using the command below. Each time, it will ask you to type or paste the value and press Enter.

### 2A. DATABASE_URL

**What is it?** The address of your production database.
**Where to find it:** Go to your Neon dashboard → your project → "Connection Details" → copy the full connection string.

It looks like this: `postgresql://user:password@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require`

**Run:**
```
pnpm exec wrangler secret put DATABASE_URL
```
Paste the connection string, press Enter. You'll see a success message.

---

### 2B. AUTH_SECRET

**What is it?** A random password used to create login tokens. Must be at least 32 characters.
**How to create one:** Open a **second** PowerShell window and run:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

This prints a long random string like `a3f8b2c1d4e5...`. Copy it.

**IMPORTANT: Save this string somewhere safe (e.g. a password manager). You will need this exact same value again in Steps 9 and 11.**

**Go back to your first PowerShell window and run:**
```
pnpm exec wrangler secret put AUTH_SECRET
```
Paste the string, press Enter.

---

### 2C. STRIPE_SECRET_KEY

**What is it?** Your Stripe secret key. This lets your API charge customers.
**Where to find it:** Stripe Dashboard → Developers → API keys → Secret key → click "Reveal" → copy.

- Use `sk_test_...` if you're testing
- Use `sk_live_...` when ready for real payments

**Run:**
```
pnpm exec wrangler secret put STRIPE_SECRET_KEY
```
Paste the key, press Enter.

---

### 2D. CRON_SECRET

**What is it?** A password that protects your scheduled background tasks (like low-stock alerts) so nobody can trigger them except Cloudflare.

**If you already set this earlier**, skip ahead to Step 2E.

**If not:** Generate one the same way as AUTH_SECRET:
```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Copy the output. Then run:
```
pnpm exec wrangler secret put CRON_SECRET
```
Paste, press Enter.

---

### 2E. ALLOW_ADD_OUT_OF_STOCK

**What is it?** Controls whether customers can buy items that are out of stock. Set to `false` for production.

**Run:**
```
pnpm exec wrangler secret put ALLOW_ADD_OUT_OF_STOCK
```
Type `false`, press Enter.

---

### 2F. We'll set two more secrets later

- **STRIPE_WEBHOOK_SECRET** — You get this in Step 6, after deploying the API.
- **CORS_ORIGINS** — You get this in Step 12, after deploying the storefront and backoffice.

Don't worry about these now.

---

## Step 3 — Create the R2 storage bucket

**What is it?** R2 is Cloudflare's file storage. Your API uses it to store product images and uploaded documents.

**Run (still in `packages\api`):**
```
pnpm exec wrangler r2 bucket create hi-seas-lures
```

- If you see **"Created bucket"** — you're done.
- If you see **"already exists"** — you're done (it was created before).
- If you see **"Please enable R2"** — go to the Cloudflare Dashboard, click "R2 Object Storage" in the left sidebar, and follow the prompts to activate it. Then run the command again.

**Product images (single source of truth):** All product images uploaded from the backoffice are stored in this R2 bucket (keys like `bo/products/<id>/<uuid>.<ext>`). The DB stores the key in `store_productimage.image`. The API serves images publicly at `GET /api/products/:productId/images/:imageId/file` (no auth), and all product list/detail responses return resolved image URLs so the storefront and backoffice can display them.

**Site images (hero, logo, trustbar):** The backoffice **Site images** tab uploads hero/logo/trustbar images to R2 (keys like `site/<slot>.<ext>`). The API stores slot metadata in the `bo_site_image` table and serves files at `GET /api/site-images/:slot/file`. The storefront loads URLs from `GET /api/config` (`site_images`). To add this table to an existing DB without running `db:push` (which can prompt about constraints/truncating), run the SQL in **`packages/api/scripts/add-bo-site-image-table.sql`** in your Neon SQL Editor (see **Step 4B** below).

---

## Step 4 — Push your database schema

**What is it?** This creates all the tables your API needs in the production database.

> **IMPORTANT — existing database with data?**
> If your production Neon database **already has data** (products, orders, etc.), **skip this step entirely**. The tables already exist. Running `db:push` on an existing database can try to change column types and **delete your data**.
>
> Only run this step if you are deploying to a **brand-new, empty** database.

**Run (still in `packages\api`):**
```
pnpm run db:push
```

This reads the `DATABASE_URL` from your `.dev.vars` file. If you want to push to production, temporarily set `DATABASE_URL` in `.dev.vars` to your Neon production connection string, run the command, then change it back.

When it finishes you should see `[✓] Changes applied` with no warnings. If you see **"data-loss"** warnings or it asks to **truncate** tables, press **No / abort** and ask for help — it means the schema doesn't match the existing database.

### Step 4B — If db:push asks about "adding constraint without truncating"

If `db:push` prompts **three** (or more) times about adding a constraint without truncating a table, it is trying to change existing tables in a way that can risk data. **Choose No / abort** and do not truncate.

To add **only** the new `bo_site_image` table (for Site images) and leave existing tables unchanged:

1. Open your **Neon** dashboard → your project → **SQL Editor**.
2. Open the file **`packages/api/scripts/add-bo-site-image-table.sql`** in your repo and copy its contents.
3. Paste into the Neon SQL Editor and run it.

That creates the `bo_site_image` table. You do **not** need to run `db:push` for that change. Deploy the API as in Step 5.

---

## Step 5 — Deploy the API

**What is it?** This uploads your API code to Cloudflare so it's live on the internet.

**Run (still in `packages\api`):**
```
pnpm exec wrangler deploy
```

Wait about 1–2 minutes. When it finishes you'll see:

```
Published hi-seas-lures-api (X.XX sec)
  https://hi-seas-lures-api.YOUR-SUBDOMAIN.workers.dev
```

**Write down that URL.** This is your live API address. You'll need it multiple times.

### Quick test

Open that URL in your browser. You should see:

```json
{"status":"ok","service":"hi-seas-lures-api"}
```

If you see that, your API is live.

---

## Step 6 — Set up Stripe webhooks

**What is this?** When a customer pays, Stripe needs to tell your API "the payment worked." It does this by sending a message (called a "webhook") to a specific URL on your API. You need to tell Stripe what that URL is.

### 6A. Figure out your webhook URL

Take your API URL from Step 5 and add `/stripe/webhook` to the end:

```
https://hi-seas-lures-api.YOUR-SUBDOMAIN.workers.dev/stripe/webhook
```

### 6B. Add the webhook in Stripe

1. Go to [dashboard.stripe.com](https://dashboard.stripe.com)
2. Click **Developers** (top right) → **Webhooks**
3. Click **Add endpoint**
4. In the "Endpoint URL" box, paste your webhook URL from 6A
5. Click **Select events**, search for and check these two:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
6. Click **Add endpoint**

### 6C. Get the webhook signing secret

1. You should now see your new endpoint's page
2. Look for **"Signing secret"** — click **Reveal**
3. Copy the value (starts with `whsec_`)

### 6D. Give it to your API

**Go back to PowerShell (in `packages\api`) and run:**
```
pnpm exec wrangler secret put STRIPE_WEBHOOK_SECRET
```
Paste the `whsec_...` value, press Enter.

---

## Step 7 — (Optional) Add a custom domain to your API

**You can skip this entirely.** The `.workers.dev` URL from Step 5 works perfectly fine. This step is only if you want your API to live at a nicer URL like `api.hi-seaslures.com`.

**Requirements:** Your domain (e.g. `hi-seaslures.com`) must already be added as an active zone in your Cloudflare account. If you haven't done that, skip this — you can do it anytime later.

**If you want to do it:**
1. Go to Cloudflare Dashboard → **Workers & Pages** → click **hi-seas-lures-api**
2. Click **Settings** → **Domains & Routes**
3. Click **Add** → **Custom Domain**
4. Type your desired subdomain (e.g. `api.hi-seaslures.com`) → click **Add**
5. Cloudflare will set up the DNS record automatically

---

## Step 8 — Deploy the Storefront

**What is this?** Your customer-facing website. People will browse products, add to cart, and check out here.

### 8A. Open a new PowerShell window and go to the storefront folder

```
cd D:\Dev\HI-Seas-Lures\storefront
```

### 8B. Deploy

```
pnpm run deploy
```

This will:
1. Build your Next.js site
2. Package it for Cloudflare Workers (using OpenNext)
3. Upload it to Cloudflare

It takes 2–5 minutes. When it finishes, you'll see a URL like:

```
https://hi-seas-storefront.YOUR-SUBDOMAIN.workers.dev
```

**Write down this URL.** This is your live storefront.

### 8C. Set the storefront's environment variables

Your storefront needs to know where the API is and what auth secret to use.

1. Go to Cloudflare Dashboard → **Workers & Pages** → click **hi-seas-storefront**
2. Click **Settings** → **Variables and Secrets**
3. Add these variables:

| Variable name | Type | Value |
|--------------|------|-------|
| `NEXT_PUBLIC_API_URL` | Plain text | Your API URL from Step 5 (e.g. `https://hi-seas-lures-api.xxx.workers.dev`) |
| `AUTH_SECRET` | Encrypt | The exact same string you saved in Step 2B |
| `AUTH_TRUST_HOST` | Plain text | `true` |
| `NEXT_PUBLIC_STRIPE_PUBLIC_KEY` | Plain text | Your Stripe publishable key (starts with `pk_test_` or `pk_live_`) |

4. Click **Save**

### 8D. Redeploy so the new variables take effect

Go back to your storefront PowerShell and run:
```
pnpm run deploy
```

---

## Step 9 — Deploy the Backoffice

**What is this?** Your staff dashboard for managing orders, products, inventory, and business operations.

### 9A. Open another PowerShell window and go to the backoffice folder

```
cd D:\Dev\HI-Seas-Lures\backoffice
```

### 9B. Deploy

```
pnpm run deploy
```

Same process as the storefront. When done, you'll see a URL like:

```
https://hi-seas-backoffice.YOUR-SUBDOMAIN.workers.dev
```

**Write down this URL.**

### 9C. Set the backoffice's environment variables

1. Go to Cloudflare Dashboard → **Workers & Pages** → click **hi-seas-backoffice**
2. Click **Settings** → **Variables and Secrets**
3. Add these variables:

| Variable name | Type | Value |
|--------------|------|-------|
| `NEXT_PUBLIC_API_URL` | Plain text | Your API URL from Step 5 |
| `AUTH_SECRET` | Encrypt | The exact same string you saved in Step 2B |
| `AUTH_TRUST_HOST` | Plain text | `true` |

4. Click **Save**

### 9D. Redeploy

```
pnpm run deploy
```

---

## Step 10 — Set CORS_ORIGINS

**What is this?** Browsers have a security rule: a website can only talk to an API if the API says "I allow this website." Right now, your API doesn't know about your storefront and backoffice URLs, so the browser will block their requests. You need to tell your API which websites are allowed.

### 10A. Go back to your API PowerShell window

```
cd D:\Dev\HI-Seas-Lures\packages\api
```

### 10B. Set the allowed URLs

```
pnpm exec wrangler secret put CORS_ORIGINS
```

When prompted, type your **storefront URL** and **backoffice URL** from Steps 8 and 9, separated by a comma with **no spaces**:

```
https://hi-seas-storefront.YOUR-SUBDOMAIN.workers.dev,https://hi-seas-backoffice.YOUR-SUBDOMAIN.workers.dev
```

Press Enter.

**If you set up custom domains** for these later (like `hi-seaslures.com` and `bo.hi-seaslures.com`), come back and update this value to include the custom domain URLs too (see Step 10C below).

### 10B.2 — Alternative: Set CORS_ORIGINS in the Cloudflare Dashboard

If you prefer not to use the command line:

1. Go to Cloudflare Dashboard → **Compute** → **Workers & Pages**.
2. Click your API worker (**hi-seas-lures-api**).
3. Click **Settings** → **Variables and Secrets**.
4. Under **Environment Variables**, click **Add** (or **Edit** if one already exists).
5. **Variable name:** `CORS_ORIGINS`  
   **Value:** your allowed origins, comma-separated, **no spaces**, e.g.  
   `https://hi-seas-storefront.bronsonmurray0.workers.dev,https://hi-seas-backoffice.bronsonmurray0.workers.dev`
6. Choose **Plain text** (CORS_ORIGINS is not sensitive).
7. Click **Save**.
8. Redeploy the API once so the new value is used (see “Updating After First Deploy” at the end of this guide).

---

## Step 10C — (Optional) Custom domains: Storefront and Backoffice

**What is this?** Serve your storefront at **hi-seaslures.com** (and optionally **www.hi-seaslures.com**) and your backoffice at **bo.hi-seaslures.com** instead of the `*.workers.dev` URLs.

**Requirements:**
- Your root domain (e.g. **hi-seaslures.com**) must be added as a zone in your Cloudflare account (DNS managed by Cloudflare).
- Storefront and backoffice must already be deployed (Steps 8 and 9).

### 10C.1 — Add custom domain to the Storefront

1. Go to Cloudflare Dashboard → **Compute** → **Workers & Pages**.
2. Click **hi-seas-storefront** (your storefront Worker).
3. Open **Settings** → **Domains & Routes**.
4. Click **Add** → **Custom Domain**.
5. Enter **hi-seaslures.com** → click **Add**. Cloudflare will create the DNS record (and SSL) for you.
6. (Optional) Add **www.hi-seaslures.com** the same way: **Add** → **Custom Domain** → **www.hi-seaslures.com** → **Add**.

### 10C.2 — Add custom domain to the Backoffice

1. In **Workers & Pages**, click **hi-seas-backoffice**.
2. Open **Settings** → **Domains & Routes**.
3. Click **Add** → **Custom Domain**.
4. Enter **bo.hi-seaslures.com** → click **Add**.

### 10C.3 — Update CORS and app URLs

So the API allows requests from the new domains and the apps know their own URLs.

#### Set CORS_ORIGINS (API)

The browser will block API calls from your new domains until the API allows them.

**Option A — Cloudflare Dashboard**

1. Go to **Workers & Pages** → click **hi-seas-lures-api** → **Settings** → **Variables and Secrets**.
2. Find **CORS_ORIGINS** (or add it). Edit so the value is a single line, comma-separated, **no spaces**, e.g.:  
   `https://hi-seaslures.com,https://www.hi-seaslures.com,https://bo.hi-seaslures.com,https://hi-seas-storefront.bronsonmurray0.workers.dev,https://hi-seas-backoffice.bronsonmurray0.workers.dev`
3. Save. Then redeploy the API once (see “Redeploy the API” below).

**Option B — Command line**

1. Open PowerShell and run:  
   `cd D:\Dev\HI-Seas-Lures\packages\api`  
   `pnpm exec wrangler secret put CORS_ORIGINS`
2. When prompted, paste the same comma-separated list (no spaces). Press Enter.
3. Redeploy the API: `pnpm exec wrangler deploy`

#### Set NEXT_PUBLIC_BACKOFFICE_URL (Storefront)

So the storefront’s “Go to Back Office” link uses your custom backoffice URL:

1. Go to **Workers & Pages** → click **hi-seas-storefront** → **Settings** → **Variables and Secrets**.
2. Add or edit a variable:  
   **Name:** `NEXT_PUBLIC_BACKOFFICE_URL`  
   **Value:** `https://bo.hi-seaslures.com`  
   **Type:** Plain text.
3. Save.  
4. Redeploy the storefront (see below) so the new value is baked into the build.

#### Redeploy storefront and backoffice

Environment variable changes (especially `NEXT_PUBLIC_*`) are applied at **build** time, so you must redeploy after changing them.

**Redeploy the storefront**

1. Open PowerShell.
2. Run:  
   `cd D:\Dev\HI-Seas-Lures\storefront`  
   `pnpm run deploy`
3. Wait for the build and deploy to finish (a few minutes).

**Redeploy the backoffice**

1. Open PowerShell (can be a new window).
2. Run:  
   `cd D:\Dev\HI-Seas-Lures\backoffice`  
   `pnpm run deploy`
3. Wait for the build and deploy to finish.

**Redeploy the API** (if you changed CORS_ORIGINS)

1. Open PowerShell.
2. Run:  
   `cd D:\Dev\HI-Seas-Lures\packages\api`  
   `pnpm exec wrangler deploy`

After this, open **https://hi-seaslures.com** for the storefront and **https://bo.hi-seaslures.com** for the backoffice.

---

## Step 11 — Smoke Test

Open each URL in your browser and check that the basics work.

### Storefront

1. **Open** your storefront URL — the homepage should load with products
2. **Browse** — click a category, click a product — pages should show content
3. **Cart** — add a product to cart — the cart icon should update
4. **Checkout** — go to checkout, use test card `4242 4242 4242 4242` (any future date, any CVC), complete payment
5. **Success** — you should see an order confirmation page

### Backoffice

1. **Open** your backoffice URL — you should see a login page
2. **Login** — sign in with a staff account
3. **Orders** — go to Orders — you should see the order you just placed
4. **Products** — go to Products — the product list should load

---

## Troubleshooting

| Problem | What to check |
|---------|--------------|
| Storefront shows a blank page or errors | Check that `NEXT_PUBLIC_API_URL` is set correctly in Cloudflare Dashboard → storefront → Settings → Variables |
| "Failed to fetch" or network errors | Check `CORS_ORIGINS` — it must include your exact storefront/backoffice URLs (with `https://`, no trailing slash) |
| Checkout payment fails | Check Stripe Dashboard → Developers → Webhooks — look for failed webhook deliveries. Verify `STRIPE_WEBHOOK_SECRET` matches |
| Backoffice login doesn't work | Check `AUTH_SECRET` is the exact same value in the API, storefront, and backoffice |
| Images don't load | Ensure R2 bucket `hi-seas-lures` exists, `R2_BUCKET` is bound in wrangler.toml, and storefront/BO use the correct API base URL (e.g. `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_MEDIA_URL`) |
| "Something went wrong" after login | Check `AUTH_TRUST_HOST=true` is set in the storefront/backoffice variables |

---

## All Secrets Reference

| Secret | Where to get it | Used by |
|--------|----------------|---------|
| `DATABASE_URL` | Neon dashboard → Connection string | API only |
| `AUTH_SECRET` | You generated it in Step 2B | API + Storefront + Backoffice (must be identical) |
| `STRIPE_SECRET_KEY` | Stripe → Developers → API keys → Secret key | API only |
| `STRIPE_WEBHOOK_SECRET` | Stripe → Webhooks → your endpoint → Signing secret | API only |
| `CRON_SECRET` | You generated it in Step 2D | API only |
| `ALLOW_ADD_OUT_OF_STOCK` | `false` | API only |
| `CORS_ORIGINS` | Your storefront + backoffice URLs, comma-separated | API only |
| `NEXT_PUBLIC_API_URL` | Your API URL from Step 5 | Storefront + Backoffice |
| `NEXT_PUBLIC_STRIPE_PUBLIC_KEY` | Stripe → Developers → API keys → Publishable key | Storefront only |
| `AUTH_TRUST_HOST` | `true` | Storefront + Backoffice |

---

## Updating After First Deploy

After your first deploy, when you make code changes, redeploy with:

```powershell
# Database (only if schema changed — e.g. new tables like bo_site_image; use production DATABASE_URL in .dev.vars)
cd D:\Dev\HI-Seas-Lures\packages\api
pnpm run db:push

# API
cd D:\Dev\HI-Seas-Lures\packages\api
pnpm exec wrangler deploy

# Storefront
cd D:\Dev\HI-Seas-Lures\storefront
pnpm run deploy

# Backoffice
cd D:\Dev\HI-Seas-Lures\backoffice
pnpm run deploy
```

You only need to run the step(s) you changed: e.g. schema change → `db:push` then API; front-end only → storefront and/or backoffice.

---

*Last updated: Feb 2026*
