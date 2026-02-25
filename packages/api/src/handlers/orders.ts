/**
 * GET /api/orders - User order history (auth required).
 */
import type { Context } from "hono";
import { eq, desc, sql } from "drizzle-orm";
import { getDb } from "../db";
import { order, orderItem } from "../schema/store";
import { getAuthenticatedUser } from "../lib/auth";
import type { Env } from "../env";

const PER_PAGE = 20;

function formatCents(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

export async function getOrders(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const userId = user.id ?? parseInt(user.sub ?? "0", 10);
  const url = new URL(c.req.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);

  const db = getDb(c.env.DATABASE_URL);

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(order)
    .where(eq(order.userId, userId));
  const totalCount = countResult[0]?.count ?? 0;

  const orders = await db
    .select()
    .from(order)
    .where(eq(order.userId, userId))
    .orderBy(desc(order.createdAt))
    .limit(PER_PAGE + 1)
    .offset((page - 1) * PER_PAGE);

  const results = [];
  for (const o of orders.slice(0, PER_PAGE)) {
    const items = await db
      .select()
      .from(orderItem)
      .where(eq(orderItem.orderId, o.id));
    results.push({
      id: o.id,
      status: o.status,
      created_at: o.createdAt?.toISOString() ?? "",
      email: o.email,
      subtotal_cents: o.subtotalCents ?? 0,
      discount_cents: o.discountCents ?? 0,
      shipping_cents: o.shippingCents ?? 0,
      total_cents: o.totalCents ?? 0,
      total_formatted: formatCents(o.totalCents ?? 0),
      items: items.map((i) => ({
        id: i.id,
        product_name: i.productName,
        quantity: i.quantity,
        unit_price_cents: i.unitPriceCents,
        line_total_cents: i.lineTotalCents,
      })),
    });
  }

  return c.json({
    orders: results,
    page,
    num_pages: Math.ceil(totalCount / PER_PAGE),
    count: totalCount,
    has_next: page * PER_PAGE < totalCount,
    has_previous: page > 1,
  });
}
