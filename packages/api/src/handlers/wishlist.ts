/**
 * GET /api/wishlist - List wishlist (auth required).
 * POST /api/wishlist/add/:product_id - Add to wishlist (auth required).
 * POST /api/wishlist/remove/:product_id - Remove from wishlist (auth required).
 */
import type { Context } from "hono";
import { eq, and, desc } from "drizzle-orm";
import { getDb } from "../db";
import { product, wishlist } from "../schema/store";
import { toProductDict } from "../lib/product-serializer";
import { getAuthenticatedUser } from "../lib/auth";
import type { Env } from "../env";

export async function getWishlist(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const userId = user.id ?? parseInt(user.sub ?? "0", 10);
  const db = getDb(c.env.DATABASE_URL);

  const items = await db
    .select()
    .from(wishlist)
    .where(eq(wishlist.userId, userId))
    .orderBy(desc(wishlist.createdAt));

  const productIds = items.map((w) => w.productId);
  const products: unknown[] = [];
  for (const w of items) {
    const [p] = await db
      .select()
      .from(product)
      .where(
        and(
          eq(product.id, w.productId),
          eq(product.isArchived, false),
          eq(product.markedForDeletion, false),
          eq(product.isPublished, true)
        )
      )
      .limit(1);
    if (p) products.push(await toProductDict(c, p));
  }

  return c.json({
    product_ids: productIds,
    products,
  });
}

export async function postWishlistAdd(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const productId = parseInt(c.req.param("product_id"), 10);
  if (isNaN(productId)) return c.json({ error: "Product not found" }, 404);

  const userId = user.id ?? parseInt(user.sub ?? "0", 10);
  const db = getDb(c.env.DATABASE_URL);

  const [p] = await db
    .select()
    .from(product)
    .where(
      and(
        eq(product.id, productId),
        eq(product.isArchived, false),
        eq(product.markedForDeletion, false),
        eq(product.isPublished, true)
      )
    )
    .limit(1);

  if (!p) return c.json({ error: "Product not found" }, 404);

  const [existing] = await db
    .select()
    .from(wishlist)
    .where(and(eq(wishlist.userId, userId), eq(wishlist.productId, productId)))
    .limit(1);
  if (!existing) {
    await db.insert(wishlist).values({ userId, productId, createdAt: new Date() });
  }

  return c.json({ success: true, product_id: productId });
}

export async function postWishlistRemove(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const productId = parseInt(c.req.param("product_id"), 10);
  const userId = user.id ?? parseInt(user.sub ?? "0", 10);
  const db = getDb(c.env.DATABASE_URL);

  await db
    .delete(wishlist)
    .where(and(eq(wishlist.userId, userId), eq(wishlist.productId, productId)));

  return c.json({ success: true });
}
