/**
 * GET /api/categories/:slug - Products in a specific category.
 */
import type { Context } from "hono";
import { eq, and, or, ilike } from "drizzle-orm";
import { getDb } from "../db";
import { product } from "../schema/store";
import { toProductDict } from "../lib/product-serializer";
import { CATEGORY_BY_SLUG } from "../data/categories";
import type { Env } from "../env";

export async function getCategoryDetail(c: Context<{ Bindings: Env }>) {
  const slug = c.req.param("slug");
  const cat = CATEGORY_BY_SLUG[slug];
  if (!cat) {
    return c.json({ error: "Category not found" }, 404);
  }

  const conditions = cat.keywords.flatMap((kw) => [
    ilike(product.name, `%${kw}%`),
    ilike(product.slug, `%${kw}%`),
  ]);
  const kwOr = or(...conditions);

  const db = getDb(c.env.DATABASE_URL);
  const products = await db
    .select()
    .from(product)
    .where(
      and(
        eq(product.isArchived, false),
        eq(product.markedForDeletion, false),
        eq(product.isPublished, true),
        kwOr!
      )
    )
    .orderBy(product.name);

  const results = await Promise.all(products.map((p) => toProductDict(c, p)));

  return c.json({
    category: cat,
    products: results,
  });
}
