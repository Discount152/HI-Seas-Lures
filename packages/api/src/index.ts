/**
 * HI Seas Lures API - Hono on Cloudflare Workers
 *
 * HI Seas Lures API. Serves:
 * - /api/* — Store API (storefront)
 * - /bo/api/* — Backoffice API
 * - /cart/* — Cart
 * - /checkout/* — Checkout
 * - /stripe/webhook — Stripe webhook
 *
 * Scheduled: low stock alerts (cron)
 */
import { Hono } from "hono";
import { cors } from "hono/cors";
import { apiRoutes } from "./routes/api";
import { boApiRoutes } from "./routes/bo";
import { cartRoutes } from "./routes/cart";
import { checkoutRoutes } from "./routes/checkout";
import { postStripeWebhook } from "./handlers/stripe-webhook";
import { runLowStockAlerts } from "./jobs/low-stock-alerts";
import { cronRoutes } from "./routes/cron";
import type { Env } from "./env";

const app = new Hono<{ Bindings: Env }>();

// Normalize trailing slashes for consistent routing
app.use("*", async (c, next) => {
  const url = new URL(c.req.url);
  if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
    const newUrl = url.origin + url.pathname.slice(0, -1) + url.search;
    return app.fetch(new Request(newUrl, c.req.raw), c.env, c.executionCtx);
  }
  await next();
});

// CORS — built per-request so origin list can come from env secrets
app.use("*", async (c, next) => {
  const allowedRaw = c.env.CORS_ORIGINS || "http://localhost:3000,http://localhost:3001";
  const allowed = allowedRaw.split(",").map((o: string) => o.trim());

  const corsMiddleware = cors({
    origin: allowed,
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "Accept", "X-Requested-With", "X-CSRFToken"],
    credentials: true,
  });

  return corsMiddleware(c, next);
});

// Health check
app.get("/", (c) => c.json({ status: "ok", service: "hi-seas-lures-api" }));

// Mount routes
app.route("/api", apiRoutes);
app.route("/bo/api", boApiRoutes);
app.route("/cart", cartRoutes);
app.route("/checkout", checkoutRoutes);
app.post("/stripe/webhook", postStripeWebhook);
app.route("/internal/cron", cronRoutes);

// Export app for testing
export { app };
export type { Env };

// Cloudflare Workers entry point
export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return app.fetch(request, env, ctx);
  },
  async scheduled(
    _event: ScheduledEvent,
    env: Env,
    ctx: ExecutionContext
  ): Promise<void> {
    ctx.waitUntil(
      runLowStockAlerts(env).then((r) => {
        if (r.count > 0 && !r.sent && r.error) {
          console.error("[low-stock-alerts]", r.error);
        } else if (r.sent) {
          console.log("[low-stock-alerts] Sent alert for", r.count, "product(s)");
        }
      })
    );
  },
};
