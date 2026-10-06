/**
 * GET /api/recommendations - You-may-like: related products or best sellers.
 */
import type { Context } from "hono";
import { eq, and, desc, sql, or, ilike, inArray } from "drizzle-orm";
import { getDb } from "../db";
import { product, orderItem, order } from "../schema/store";
import { toProductDict } from "../lib/product-serializer";
import { CATEGORIES } from "../data/categories";
import type { Env } from "../env";

function getRelatedProducts(
  c: Context<{ Bindings: Env }>,
  p: { id: number; name: string; slug: string },
  limit: number
): Promise<unknown[]> {
  const db = getDb(c.env.DATABASE_URL);
  let cat: (typeof CATEGORIES)[number] | null = null;
  for (const catItem of CATEGORIES) {
    for (const kw of catItem.keywords) {
      if (
        p.name.toLowerCase().includes(kw.toLowerCase()) ||
        p.slug.toLowerCase().includes(kw.toLowerCase())
      ) {
        cat = catItem;
        break;
      }
    }
    if (cat) break;
  }

  const baseWhere = and(
    eq(product.isArchived, false),
    eq(product.markedForDeletion, false),
    eq(product.isPublished, true),
    eq(product.isActive, true)
  );

  if (cat) {
    const kwConditions = cat.keywords.flatMap((kw) => [
      ilike(product.name, `%${kw}%`),
      ilike(product.slug, `%${kw}%`),
    ]);
    const kwOr = kwConditions.length > 0 ? or(...kwConditions) : undefined;
    return db
      .select()
      .from(product)
      .where(and(baseWhere, sql`${product.id} != ${p.id}`, kwOr!))
      .orderBy(desc(product.createdAt))
      .limit(limit)
      .then((rows) =>
        Promise.all(rows.map((r) => toProductDict(c, r)))
      );
  }

  return db
    .select()
    .from(product)
    .where(and(baseWhere, sql`${product.id} != ${p.id}`))
    .orderBy(desc(product.createdAt))
    .limit(limit)
    .then((rows) => Promise.all(rows.map((r) => toProductDict(c, r))));
}

export async function getRecommendations(c: Context<{ Bindings: Env }>) {
  const url = new URL(c.req.url);
  const productId = url.searchParams.get("product_id")?.trim();
  const slugParam = url.searchParams.get("slug")?.trim();
  const limit = Math.min(20, Math.max(1, parseInt(url.searchParams.get("limit") || "8", 10) || 8));

  const db = getDb(c.env.DATABASE_URL);

  if (productId || slugParam) {
    let p: { id: number; name: string; slug: string } | undefined;
    if (productId) {
      const [found] = await db
        .select({ id: product.id, name: product.name, slug: product.slug })
        .from(product)
        .where(eq(product.id, parseInt(productId, 10)))
        .limit(1);
      p = found;
    } else if (slugParam) {
      const [found] = await db
        .select({ id: product.id, name: product.name, slug: product.slug })
        .from(product)
        .where(eq(product.slug, slugParam))
        .limit(1);
      p = found;
    }
    if (!p) return c.json({ results: [] });
    const [full] = await db.select().from(product).where(eq(product.id, p.id)).limit(1);
    if (full?.isArchived || full?.markedForDeletion || !full?.isPublished) return c.json({ results: [] });
    const results = await getRelatedProducts(c, p, limit);
    return c.json({ results });
  }

  // No product context: best sellers (14d) or newest
  const cutoff = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const bestSellers = await db
    .select({
      productId: orderItem.productId,
      unitsSold: sql<number>`coalesce(sum(${orderItem.quantity}), 0)::int`,
    })
    .from(orderItem)
    .innerJoin(order, eq(orderItem.orderId, order.id))
    .where(
      and(
        eq(order.status, "paid"),
        sql`${order.createdAt} >= ${cutoff}`
      )
    )
    .groupBy(orderItem.productId)
    .orderBy(desc(sql`coalesce(sum(${orderItem.quantity}), 0)`))
    .limit(limit);

  const ids = bestSellers.map((r) => r.productId).filter((id): id is number => id != null);
  if (ids.length > 0) {
    const products = await db
      .select()
      .from(product)
      .where(
        and(
          inArray(product.id, ids),
          eq(product.isArchived, false),
          eq(product.markedForDeletion, false),
          eq(product.isPublished, true)
        )
    );
    const orderMap = new Map(ids.map((id, i) => [id, i]));
    products.sort((a, b) => (orderMap.get(a.id) ?? 99) - (orderMap.get(b.id) ?? 99));
    const results = await Promise.all(products.slice(0, limit).map((p) => toProductDict(c, p)));
    return c.json({ results });
  }

  const products = await db
    .select()
    .from(product)
    .where(and(eq(product.isArchived, false), eq(product.markedForDeletion, false), eq(product.isPublished, true)))
    .orderBy(desc(product.createdAt))
    .limit(limit);
  const results = await Promise.all(products.map((p) => toProductDict(c, p)));
  return c.json({ results });
}
