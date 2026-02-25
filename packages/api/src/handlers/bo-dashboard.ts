/**
 * Backoffice dashboard handlers - recent orders, recent activity.
 * Requires staff auth.
 */
import type { Context } from "hono";
import { eq, desc, sql, inArray } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { order, orderItem, product, stockLevel } from "../schema/store";
import type { Env } from "../env";

const DEFAULT_RECENT_LIMIT = 10;
const DEFAULT_ACTIVITY_LIMIT = 15;

export async function getBoDashboardRecentOrders(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get("limit") || String(DEFAULT_RECENT_LIMIT), 10) || DEFAULT_RECENT_LIMIT));

  const orders = await db
    .select()
    .from(order)
    .orderBy(desc(order.createdAt))
    .limit(limit);

  const results = await Promise.all(
    orders.map(async (o) => {
      const items = await db
        .select({ productName: orderItem.productName })
        .from(orderItem)
        .where(eq(orderItem.orderId, o.id))
        .orderBy(orderItem.id)
        .limit(1);
      const itemsAll = await db
        .select({ quantity: orderItem.quantity })
        .from(orderItem)
        .where(eq(orderItem.orderId, o.id));
      const itemsCount = itemsAll.reduce((sum, i) => sum + (i.quantity ?? 0), 0);

      return {
        id: o.id,
        created_at: o.createdAt?.toISOString() ?? "",
        status: o.status ?? "pending",
        shipping_name: o.shippingName ?? "",
        email: o.email ?? "",
        total_cents: o.totalCents ?? 0,
        items_count: itemsCount,
        first_item_product_name: items[0]?.productName ?? null,
      };
    })
  );

  return c.json({ results });
}

export async function getBoDashboardRecentActivity(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get("limit") || String(DEFAULT_ACTIVITY_LIMIT), 10) || DEFAULT_ACTIVITY_LIMIT));

  const activities: Array<{
    type: "order_paid" | "low_stock";
    at: string;
    description: string;
    order_id?: number;
    product_id?: number;
  }> = [];

  const paidOrders = await db
    .select()
    .from(order)
    .where(eq(order.status, "paid"))
    .orderBy(desc(order.createdAt))
    .limit(limit);

  for (const o of paidOrders) {
    activities.push({
      type: "order_paid",
      at: o.createdAt?.toISOString() ?? "",
      description: `Order #${o.id} paid`,
      order_id: o.id,
    });
  }

  const stockByProduct = await db
    .select({
      productId: stockLevel.productId,
      totalQty: sql<number>`COALESCE(SUM(${stockLevel.quantity} - ${stockLevel.reservedQuantity}), 0)::int`,
      reorderPoint: sql<number>`MAX(${stockLevel.reorderPoint})::int`,
    })
    .from(stockLevel)
    .groupBy(stockLevel.productId);

  const lowStockProductIds = stockByProduct
    .filter((s) => {
      const rp = s.reorderPoint ?? 0;
      const qty = s.totalQty ?? 0;
      return rp > 0 && qty > 0 && qty <= rp;
    })
    .map((s) => s.productId);

  if (lowStockProductIds.length > 0) {
    const products = await db
      .select({ id: product.id, name: product.name })
      .from(product)
      .where(inArray(product.id, lowStockProductIds));

    for (const p of products.slice(0, 10)) {
      activities.push({
        type: "low_stock",
        at: new Date().toISOString(),
        description: `${p.name} is low on stock`,
        product_id: p.id,
      });
    }
  }

  activities.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return c.json({ results: activities.slice(0, limit) });
}
