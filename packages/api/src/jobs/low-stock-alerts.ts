/**
 * Low stock alert job - runs on cron (e.g. daily).
 * Queries products at or below reorder_point, sends email via Resend.
 *
 * Env: DATABASE_URL, LOW_STOCK_ALERT_EMAIL (comma-separated), RESEND_API_KEY,
 *      LOW_STOCK_FROM_EMAIL (optional, default: "Alerts <alerts@resend.dev>")
 */
import { sql, and, eq, asc } from "drizzle-orm";
import { getDb } from "../db";
import { stockLevel, product } from "../schema/store";

export type LowStockEnv = {
  DATABASE_URL: string;
  LOW_STOCK_ALERT_EMAIL?: string;
  RESEND_API_KEY?: string;
  LOW_STOCK_FROM_EMAIL?: string;
};

export async function runLowStockAlerts(env: LowStockEnv): Promise<{ sent: boolean; count: number; error?: string }> {
  const to = (env.LOW_STOCK_ALERT_EMAIL ?? "").trim();
  if (!to) {
    return { sent: false, count: 0 };
  }
  const addresses = to.split(",").map((a) => a.trim()).filter(Boolean);
  if (addresses.length === 0) {
    return { sent: false, count: 0 };
  }

  const db = getDb(env.DATABASE_URL);

  const levels = await db
    .select({
      productId: stockLevel.productId,
      productName: product.name,
      productSku: product.sku,
      quantity: stockLevel.quantity,
      reorderPoint: stockLevel.reorderPoint,
      reorderQuantity: stockLevel.reorderQuantity,
    })
    .from(stockLevel)
    .innerJoin(product, eq(stockLevel.productId, product.id))
    .where(
      and(
        eq(stockLevel.locationId, "main"),
        sql`${stockLevel.reorderPoint} IS NOT NULL`,
        sql`${stockLevel.quantity} <= ${stockLevel.reorderPoint}`
      )
    )
    .orderBy(asc(stockLevel.quantity));

  if (levels.length === 0) {
    return { sent: false, count: 0 };
  }

  const lines = levels.map(
    (l) =>
      `  • ${l.productName} (SKU: ${l.productSku ?? "—"}): quantity=${l.quantity ?? 0}, reorder at ${l.reorderPoint ?? "?"}` +
      (l.reorderQuantity ? `, order qty ${l.reorderQuantity}` : "")
  );
  const body = "Products at or below reorder point:\n\n" + lines.join("\n");
  const subject = `Low stock alert: ${levels.length} product(s) need reorder`;

  const apiKey = (env.RESEND_API_KEY ?? "").trim();
  if (!apiKey) {
    return { sent: false, count: levels.length, error: "RESEND_API_KEY not set" };
  }

  const from = (env.LOW_STOCK_FROM_EMAIL ?? "Alerts <onboarding@resend.dev>").trim();

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      from,
      to: addresses,
      subject,
      text: body,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    return { sent: false, count: levels.length, error: `Resend API error: ${res.status} ${err}` };
  }

  return { sent: true, count: levels.length };
}
