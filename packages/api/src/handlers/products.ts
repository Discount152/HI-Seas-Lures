/**
 * Product handlers - GET /api/products, GET /api/products/:slug, GET /api/products/:id/images/:imageId/file
 */
import type { Context } from "hono";
import { eq, and, sql, desc, asc, inArray, gte } from "drizzle-orm";
import { getDb } from "../db";
import { product, productImage, productTag, productTags, order, orderItem } from "../schema/store";
import { getApiBase, resolveProductImageUrl } from "../lib/api-base";
import { toProductDict } from "../lib/product-serializer";
import type { Env } from "../env";

const PER_PAGE = 12;
const NEW_ARRIVALS_DAYS = 7;
const BEST_SELLERS_DAYS = 14;

function formatPrice(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

function emptyPage(page: number, extra?: Record<string, unknown>) {
  return {
    results: [],
    page,
    num_pages: 0,
    count: 0,
    has_next: false,
    has_previous: false,
    ...extra,
  };
}

async function resolveTaggedProductIds(
  db: ReturnType<typeof getDb>,
  requiredTagSlugs: string[]
): Promise<number[] | "none" | "invalid"> {
  if (requiredTagSlugs.length === 0) return [];

  const tags = await db
    .select()
    .from(productTag)
    .where(inArray(productTag.slug, requiredTagSlugs));
  const found = new Set(tags.map((t) => t.slug));
  if (requiredTagSlugs.some((slug) => !found.has(slug))) return "invalid";

  const tagIds = tags.map((t) => t.id);
  const rows = await db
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

  const ids = rows.map((r) => r.productId);
  return ids.length === 0 ? "none" : ids;
}

function buildPublishedWhere(taggedIds: number[] | null, newArrivalsOnly: boolean) {
  const conditions = [
    eq(product.isArchived, false),
    eq(product.markedForDeletion, false),
    eq(product.isPublished, true),
  ];
  if (taggedIds && taggedIds.length > 0) {
    conditions.push(inArray(product.id, taggedIds));
  }
  if (newArrivalsOnly) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - NEW_ARRIVALS_DAYS);
    cutoff.setHours(0, 0, 0, 0);
    conditions.push(gte(product.createdAt, cutoff));
  }
  return and(...conditions);
}

export async function getProducts(c: Context) {
  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const sort = (url.searchParams.get("sort") || "newest").trim();

  const shape = url.searchParams.get("shape")?.trim() ?? "";
  const waterType = url.searchParams.get("water_type")?.trim() ?? "";
  const speciesStr = url.searchParams.get("species")?.trim() ?? "";
  const depthStr = url.searchParams.get("depth_current")?.trim() ?? "";

  const requiredTagSlugs = [
    ...(shape ? [shape] : []),
    ...(waterType ? [waterType] : []),
    ...(speciesStr ? speciesStr.split(",").map((s) => s.trim()).filter(Boolean) : []),
    ...(depthStr ? depthStr.split(",").map((s) => s.trim()).filter(Boolean) : []),
  ];

  const tagFilter = await resolveTaggedProductIds(db, requiredTagSlugs);
  if (tagFilter === "invalid" || tagFilter === "none") {
    return c.json(
      emptyPage(page, sort === "best_sellers_14d" ? { best_sellers_has_sales: false } : undefined)
    );
  }

  const taggedIds = requiredTagSlugs.length > 0 ? tagFilter : null;
  const newArrivalsOnly = sort === "new_arrivals";
  const whereClause = buildPublishedWhere(taggedIds, newArrivalsOnly);

  if (sort === "best_sellers_14d") {
    const cutoff = new Date(Date.now() - BEST_SELLERS_DAYS * 24 * 60 * 60 * 1000);
    const salesConditions = [eq(order.status, "paid"), gte(order.createdAt, cutoff)];
    if (taggedIds && taggedIds.length > 0) {
      salesConditions.push(inArray(orderItem.productId, taggedIds));
    }

    const bestSellers = await db
      .select({
        productId: orderItem.productId,
        unitsSold: sql<number>`coalesce(sum(${orderItem.quantity}), 0)::int`,
      })
      .from(orderItem)
      .innerJoin(order, eq(orderItem.orderId, order.id))
      .where(and(...salesConditions))
      .groupBy(orderItem.productId)
      .orderBy(desc(sql`coalesce(sum(${orderItem.quantity}), 0)`));

    const salesIds = bestSellers.map((r) => r.productId).filter((id): id is number => id != null);
    const bestSellersHasSales = salesIds.length > 0;

    let orderedIds: number[];
    if (bestSellersHasSales) {
      orderedIds = salesIds;
    } else {
      const fallback = await db
        .select({ id: product.id })
        .from(product)
        .where(whereClause)
        .orderBy(desc(product.createdAt));
      orderedIds = fallback.map((r) => r.id);
    }

    const totalCount = orderedIds.length;
    const offset = (page - 1) * PER_PAGE;
    const pageIds = orderedIds.slice(offset, offset + PER_PAGE);
    if (pageIds.length === 0) {
      return c.json(
        emptyPage(page, { best_sellers_has_sales: bestSellersHasSales })
      );
    }

    const rows = await db.select().from(product).where(inArray(product.id, pageIds));
    const orderMap = new Map(pageIds.map((id, i) => [id, i]));
    rows.sort((a, b) => (orderMap.get(a.id) ?? 99) - (orderMap.get(b.id) ?? 99));

    const results = await Promise.all(rows.map((p) => toProductDict(c, p)));
    return c.json({
      results,
      page,
      num_pages: Math.ceil(totalCount / PER_PAGE),
      count: totalCount,
      has_next: page * PER_PAGE < totalCount,
      has_previous: page > 1,
      best_sellers_has_sales: bestSellersHasSales,
    });
  }

  const orderBy =
    sort === "price_asc"
      ? asc(product.priceCents)
      : sort === "price_desc"
        ? desc(product.priceCents)
        : sort === "name"
          ? asc(product.name)
          : desc(product.createdAt);

  const offset = (page - 1) * PER_PAGE;
  const products = await db
    .select()
    .from(product)
    .where(whereClause)
    .orderBy(orderBy)
    .limit(PER_PAGE + 1)
    .offset(offset);

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(product)
    .where(whereClause);
  const totalCount = countResult[0]?.count ?? 0;

  const results = await Promise.all(
    products.slice(0, PER_PAGE).map((p) => toProductDict(c, p))
  );

  return c.json({
    results,
    page,
    num_pages: Math.ceil(totalCount / PER_PAGE),
    count: totalCount,
    has_next: page * PER_PAGE < totalCount,
    has_previous: page > 1,
  });
}

export async function getProductBySlug(c: Context) {
  const slug = c.req.param("slug");
  const db = getDb(c.env.DATABASE_URL);

  const [p] = await db
    .select()
    .from(product)
    .where(and(eq(product.slug, slug), eq(product.isArchived, false), eq(product.markedForDeletion, false), eq(product.isPublished, true)));

  if (!p) {
    return c.json({ error: "Product not found" }, 404);
  }

  const images = await db
    .select()
    .from(productImage)
    .where(eq(productImage.productId, p.id))
    .orderBy(productImage.sortOrder);

  const primaryImg = images.find((i) => i.isPrimary) || images[0];
  const rawImageUrl = p.image || primaryImg?.image || "";
  const apiBase = getApiBase(c as Context<{ Bindings: Env }>);
  const imageUrl = resolveProductImageUrl(apiBase, p.id, primaryImg?.id, rawImageUrl);

  const serialized = await toProductDict(c, p);
  return c.json({
    ...serialized,
    image_url: imageUrl,
    images: images.map((i) => ({
      id: i.id,
      url: resolveProductImageUrl(apiBase, p.id, i.id, i.image),
      alt: i.altText ?? p.name,
      sort_order: i.sortOrder,
      is_primary: i.isPrimary,
    })),
  });
}

/**
 * GET /api/products/:productId/images/:imageId/file — serve product image from R2 (no auth).
 * Single source of truth: R2 bucket; this endpoint allows storefront and backoffice to display images.
 */
export async function getProductImageFile(c: Context<{ Bindings: Env }>) {
  const productId = parseInt(c.req.param("productId"), 10);
  const imageId = parseInt(c.req.param("imageId"), 10);
  if (isNaN(productId) || isNaN(imageId)) return c.json({ error: "Invalid ID" }, 400);

  const db = getDb(c.env.DATABASE_URL);
  const [img] = await db
    .select({ image: productImage.image })
    .from(productImage)
    .where(and(eq(productImage.productId, productId), eq(productImage.id, imageId)))
    .limit(1);

  if (!img?.image || !img.image.startsWith("bo/")) {
    return c.json({ error: "Not found" }, 404);
  }

  const env = c.env;
  if (!env.R2_BUCKET) return c.json({ error: "File storage not configured" }, 501);

  const obj = await env.R2_BUCKET.get(img.image);
  if (!obj) return c.json({ error: "Not found" }, 404);

  return new Response(obj.body, {
    headers: {
      "Content-Type": obj.httpMetadata?.contentType ?? "image/jpeg",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
