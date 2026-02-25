/**
 * GET /api/returns - List returns (auth required).
 * POST /api/returns/create - Create return (auth required).
 * GET /api/returns/:id - Return detail (auth required).
 */
import type { Context } from "hono";
import { eq, desc, sql } from "drizzle-orm";
import { getDb } from "../db";
import { order, orderItem, storeReturn, returnItem } from "../schema/store";
import { getAuthenticatedUser } from "../lib/auth";
import type { Env } from "../env";

const PER_PAGE = 20;

export async function getReturnsList(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const userId = user.id ?? parseInt(user.sub ?? "0", 10);
  const url = new URL(c.req.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);

  const db = getDb(c.env.DATABASE_URL);

  const returns = await db
    .select()
    .from(storeReturn)
    .where(eq(storeReturn.userId, userId))
    .orderBy(desc(storeReturn.createdAt))
    .limit(PER_PAGE + 1)
    .offset((page - 1) * PER_PAGE);

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(storeReturn)
    .where(eq(storeReturn.userId, userId));
  const totalCount = countResult[0]?.count ?? 0;

  const results = [];
  for (const r of returns.slice(0, PER_PAGE)) {
    const items = await db
      .select({
        orderItemId: returnItem.orderItemId,
        quantity: returnItem.quantity,
        productName: orderItem.productName,
      })
      .from(returnItem)
      .innerJoin(orderItem, eq(returnItem.orderItemId, orderItem.id))
      .where(eq(returnItem.returnRequestId, r.id));
    results.push({
      id: r.id,
      order_id: r.orderId,
      status: r.status,
      reason: r.reason ?? "",
      rma_number: r.rmaNumber ?? "",
      created_at: r.createdAt?.toISOString() ?? "",
      updated_at: r.updatedAt?.toISOString() ?? "",
      items: items.map((i) => ({
        order_item_id: i.orderItemId,
        product_name: i.productName,
        quantity: i.quantity,
      })),
    });
  }

  return c.json({
    returns: results,
    page,
    num_pages: Math.ceil(totalCount / PER_PAGE),
    count: totalCount,
    has_next: page * PER_PAGE < totalCount,
    has_previous: page > 1,
  });
}

export async function postReturnCreate(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: "Invalid JSON" }, 400);
  }

  const orderId = body.order_id != null ? parseInt(String(body.order_id), 10) : undefined;
  if (!orderId) return c.json({ error: "order_id is required" }, 400);

  const userId = user.id ?? parseInt(user.sub ?? "0", 10);
  const db = getDb(c.env.DATABASE_URL);

  const [ord] = await db
    .select()
    .from(order)
    .where(eq(order.id, orderId))
    .limit(1);

  if (!ord || ord.userId !== userId) {
    return c.json({ error: "Order not found" }, 404);
  }
  if (ord.status !== "paid") {
    return c.json({ error: "Only paid orders can be returned" }, 400);
  }

  const reason = String(body.reason ?? "").trim();
  const itemsData = (body.items as Array<{ order_item_id?: number; quantity?: number }>) ?? [];
  if (!Array.isArray(itemsData) || itemsData.length === 0) {
    return c.json({ error: "At least one item with quantity is required" }, 400);
  }

  const orderItems = await db
    .select()
    .from(orderItem)
    .where(eq(orderItem.orderId, orderId));
  const orderItemIds = new Set(orderItems.map((i) => i.id));
  const orderItemQty = new Map(orderItems.map((i) => [i.id, i.quantity]));
  const returnQuantities: Record<number, number> = {};
  for (const entry of itemsData) {
    const oiId = entry.order_item_id;
    const qty = parseInt(String(entry.quantity ?? 0), 10);
    if (oiId != null && orderItemIds.has(oiId) && qty > 0) {
      const maxQty = orderItemQty.get(oiId) ?? 0;
      returnQuantities[oiId] = Math.min(qty, maxQty);
    }
  }
  if (Object.keys(returnQuantities).length === 0) {
    return c.json({ error: "Valid items with quantity required" }, 400);
  }

  const year = new Date().getFullYear();
  const prefix = `RMA-${year}-`;
  const existing = await db
    .select({ rmaNumber: storeReturn.rmaNumber })
    .from(storeReturn)
    .where(sql`${storeReturn.rmaNumber} LIKE ${prefix + "%"}`);
  let nextNum = 1;
  for (const row of existing) {
    const n = parseInt(String(row.rmaNumber ?? "").replace(prefix, ""), 10);
    if (!isNaN(n) && n >= nextNum) nextNum = n + 1;
  }
  const rmaNumber = `${prefix}${String(nextNum).padStart(4, "0")}`;

  const [ret] = await db
    .insert(storeReturn)
    .values({
      orderId,
      userId,
      status: "requested",
      reason,
      rmaNumber,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning({ id: storeReturn.id, rmaNumber: storeReturn.rmaNumber, status: storeReturn.status });

  for (const [oiId, qty] of Object.entries(returnQuantities)) {
    await db.insert(returnItem).values({
      returnRequestId: ret!.id,
      orderItemId: parseInt(oiId, 10),
      quantity: qty,
    });
  }

  return c.json(
    {
      id: ret!.id,
      rma_number: ret!.rmaNumber,
      status: ret!.status,
    },
    201
  );
}

export async function getReturnDetail(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const returnId = parseInt(c.req.param("id"), 10);
  if (isNaN(returnId)) return c.json({ error: "Return not found" }, 404);

  const userId = user.id ?? parseInt(user.sub ?? "0", 10);
  const db = getDb(c.env.DATABASE_URL);

  const [r] = await db
    .select()
    .from(storeReturn)
    .where(eq(storeReturn.id, returnId))
    .limit(1);

  if (!r || r.userId !== userId) {
    return c.json({ error: "Return not found" }, 404);
  }

  const items = await db
    .select({
      orderItemId: returnItem.orderItemId,
      quantity: returnItem.quantity,
      productName: orderItem.productName,
    })
    .from(returnItem)
    .innerJoin(orderItem, eq(returnItem.orderItemId, orderItem.id))
    .where(eq(returnItem.returnRequestId, r.id));

  return c.json({
    id: r.id,
    order_id: r.orderId,
    status: r.status,
    reason: r.reason ?? "",
    rma_number: r.rmaNumber ?? "",
    created_at: r.createdAt?.toISOString() ?? "",
    updated_at: r.updatedAt?.toISOString() ?? "",
    items: items.map((i) => ({
      order_item_id: i.orderItemId,
      product_name: i.productName,
      quantity: i.quantity,
    })),
  });
}
