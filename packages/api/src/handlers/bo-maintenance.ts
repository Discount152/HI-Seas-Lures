/**
 * Backoffice maintenance handlers — delete test orders, etc.
 * Requires staff auth; destructive actions require superuser.
 */
import type { Context } from "hono";
import { eq, and, inArray } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { order, orderItem, storeReturn, returnItem } from "../schema/store";
import { document, contentType, bankTransaction } from "../schema/bo";
import type { Env } from "../env";

export async function deleteOrdersByIds(db: ReturnType<typeof getDb>, orderIds: number[]): Promise<void> {
  if (orderIds.length === 0) return;

  const returnsForOrders = await db
    .select({ id: storeReturn.id })
    .from(storeReturn)
    .where(inArray(storeReturn.orderId, orderIds));
  const returnIds = returnsForOrders.map((r) => r.id);

  if (returnIds.length > 0) {
    await db.delete(returnItem).where(inArray(returnItem.returnRequestId, returnIds));
  }
  await db.delete(storeReturn).where(inArray(storeReturn.orderId, orderIds));
  await db.delete(orderItem).where(inArray(orderItem.orderId, orderIds));

  const [ct] = await db
    .select({ id: contentType.id })
    .from(contentType)
    .where(and(eq(contentType.appLabel, "store"), eq(contentType.model, "order")))
    .limit(1);
  if (ct) {
    await db
      .delete(document)
      .where(and(eq(document.contentTypeId, ct.id), inArray(document.objectId, orderIds)));
  }

  await db
    .update(bankTransaction)
    .set({ orderId: null })
    .where(inArray(bankTransaction.orderId, orderIds));

  await db.delete(order).where(inArray(order.id, orderIds));
}

/**
 * POST /bo/api/maintenance/delete-test-orders
 * Body: {} or { include_all_orders: true } to also delete orders that predate is_test (one-time cleanup).
 * Deletes all orders where is_test = true (and optionally all orders), plus related data.
 * Superuser only.
 */
export async function postBoDeleteTestOrders(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);
  if (!user.is_superuser) {
    return c.json({ error: "Only superusers can delete test orders" }, 403);
  }

  let body: { include_all_orders?: boolean } = {};
  try {
    body = (await c.req.json()) as { include_all_orders?: boolean };
  } catch {
    // no body is fine
  }

  const db = getDb(c.env.DATABASE_URL);

  let orderIds: number[];
  if (body.include_all_orders === true) {
    const all = await db.select({ id: order.id }).from(order);
    orderIds = all.map((o) => o.id);
  } else {
    const testOrders = await db
      .select({ id: order.id })
      .from(order)
      .where(eq(order.isTest, true));
    orderIds = testOrders.map((o) => o.id);
  }

  if (orderIds.length === 0) {
    return c.json({
      deleted: 0,
      message: body.include_all_orders ? "No orders found." : "No test orders found. Orders placed before is_test was added can be removed with “Include all orders”.",
    });
  }

  await deleteOrdersByIds(db, orderIds);

  return c.json({
    deleted: orderIds.length,
    message: `Removed ${orderIds.length} order(s) and all related data.`,
  });
}
