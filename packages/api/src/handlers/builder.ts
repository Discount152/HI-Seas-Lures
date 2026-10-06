/**
 * GET /api/builder/results - Filter products by builder selections (water_type, species, depth_current).
 * Products must have ALL specified tags (AND logic).
 */
import type { Context } from "hono";
import { eq, and, desc, inArray, sql } from "drizzle-orm";
import { getDb } from "../db";
import { product, productTag, productTags } from "../schema/store";
import { toProductDict } from "../lib/product-serializer";
import type { Env } from "../env";

const PER_PAGE = 12;

export async function getBuilderResults(c: Context<{ Bindings: Env }>) {
  const url = new URL(c.req.url);
  const waterType = url.searchParams.get("water_type")?.trim() ?? "";
  const speciesStr = url.searchParams.get("species")?.trim() ?? "";
  const depthCurrentStr = url.searchParams.get("depth_current")?.trim() ?? "";
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);

  if (!waterType) {
    return c.json({ error: "water_type is required" }, 400);
  }

  const requiredTagSlugs: string[] = [waterType];
  if (speciesStr) {
    requiredTagSlugs.push(...speciesStr.split(",").map((s) => s.trim()).filter(Boolean));
  }
  if (depthCurrentStr) {
    requiredTagSlugs.push(...depthCurrentStr.split(",").map((s) => s.trim()).filter(Boolean));
  }

  if (requiredTagSlugs.length === 0) {
    return c.json({ error: "At least one selection is required" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);

  const tags = await db
    .select()
    .from(productTag)
    .where(inArray(productTag.slug, requiredTagSlugs));
  const tagSlugsFound = new Set(tags.map((t) => t.slug));
  const tagSlugsRequested = new Set(requiredTagSlugs);
  const missing = [...tagSlugsRequested].filter((s) => !tagSlugsFound.has(s));
  if (missing.length > 0) {
    return c.json({ error: `Invalid tag slugs: ${missing.join(", ")}` }, 400);
  }

  const tagIds = tags.map((t) => t.id);

  // Products that have ALL required tags: join product_tags, group by product_id, having count = len(requiredTagSlugs)
  const productIdsWithAllTags = await db
    .select({ productId: productTags.productId })
    .from(productTags)
    .innerJoin(product, eq(product.id, productTags.productId))
    .where(
      and(
        eq(product.isArchived, false),
        eq(product.markedForDeletion, false),
        eq(product.isPublished, true),
        inArray(productTags.producttagId, tagIds)
      )
    )
    .groupBy(productTags.productId)
    .having(sql`count(distinct ${productTags.producttagId}) = ${tagIds.length}`);

  const ids = productIdsWithAllTags.map((r) => r.productId);
  if (ids.length === 0) {
    return c.json({
      results: [],
      page: 1,
      num_pages: 0,
      count: 0,
      has_next: false,
      has_previous: false,
    });
  }

  const offset = (page - 1) * PER_PAGE;
  const products = await db
    .select()
    .from(product)
    .where(and(inArray(product.id, ids), eq(product.isArchived, false), eq(product.markedForDeletion, false), eq(product.isPublished, true)))
    .orderBy(desc(product.createdAt))
    .limit(PER_PAGE + 1)
    .offset(offset);

  const results = await Promise.all(
    products.slice(0, PER_PAGE).map((p) => toProductDict(c, p, { includeVariants: true }))
  );

  const totalCount = ids.length;
  return c.json({
    results,
    page,
    num_pages: Math.ceil(totalCount / PER_PAGE),
    count: totalCount,
    has_next: page * PER_PAGE < totalCount,
    has_previous: page > 1,
  });
}
