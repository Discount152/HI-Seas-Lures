/**
 * GET /api/limited-drops - Limited drop products (paginated, sortable).
 */
import type { Context } from "hono";
import { eq, and, desc, asc, sql } from "drizzle-orm";
import { getDb } from "../db";
import { product } from "../schema/store";
import { toProductDict } from "../lib/product-serializer";
import type { Env } from "../env";

const PER_PAGE = 15;

export async function getLimitedDrops(c: Context<{ Bindings: Env }>) {
  const url = new URL(c.req.url);
  const sort = (url.searchParams.get("sort") || "newest").trim().toLowerCase();
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);

  const db = getDb(c.env.DATABASE_URL);

  const validSort = sort === "oldest" ? "oldest" : "newest";

  const offset = (page - 1) * PER_PAGE;
  const products = await db
    .select()
    .from(product)
    .where(
      and(
        eq(product.isArchived, false),
        eq(product.markedForDeletion, false),
        eq(product.isPublished, true),
        eq(product.isLimitedDrop, true)
      )
    )
    .orderBy(
      validSort === "oldest"
        ? asc(product.limitedDropReleasedAt)
        : desc(product.limitedDropReleasedAt),
      desc(product.id)
    )
    .limit(PER_PAGE + 1)
    .offset(offset);

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(product)
    .where(
      and(
        eq(product.isArchived, false),
        eq(product.markedForDeletion, false),
        eq(product.isPublished, true),
        eq(product.isLimitedDrop, true)
      )
    );
  const totalCount = countResult[0]?.count ?? 0;

  const results = await Promise.all(
    products.slice(0, PER_PAGE).map((p) => toProductDict(c, p, { includeGallery: true }))
  );

  return c.json({
    results,
    page,
    num_pages: Math.ceil(totalCount / PER_PAGE),
    count: totalCount,
    has_next: page * PER_PAGE < totalCount,
    has_previous: page > 1,
    sort: validSort,
  });
}
