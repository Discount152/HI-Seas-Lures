/**
 * Internal cron routes - for manual triggering (e.g. testing).
 * Protect with CRON_SECRET header to prevent unauthorized runs.
 */
import { Hono, type Context } from "hono";
import { runLowStockAlerts } from "../jobs/low-stock-alerts";
import { runSyncPimErp } from "../jobs/sync-pim-erp";
import { runSyncMarketplaces } from "../jobs/sync-marketplaces";
import type { Env } from "../env";

function requireCronSecret(c: Context<{ Bindings: Env }>): boolean {
  const secret = c.req.header("X-Cron-Secret") || c.req.header("Authorization")?.replace("Bearer ", "");
  const expected = c.env.CRON_SECRET;
  if (expected && secret !== expected) return false;
  return true;
}

export const cronRoutes = new Hono<{ Bindings: Env }>();

cronRoutes.get("/low-stock", async (c) => {
  if (!requireCronSecret(c)) return c.json({ error: "Unauthorized" }, 401);
  const result = await runLowStockAlerts(c.env);
  return c.json(result);
});

cronRoutes.get("/sync-pim-erp", async (c) => {
  if (!requireCronSecret(c)) return c.json({ error: "Unauthorized" }, 401);
  const result = await runSyncPimErp();
  return c.json(result);
});

cronRoutes.get("/sync-marketplaces", async (c) => {
  if (!requireCronSecret(c)) return c.json({ error: "Unauthorized" }, 401);
  const result = await runSyncMarketplaces();
  return c.json(result);
});
