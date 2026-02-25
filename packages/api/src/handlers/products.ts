/**
 * Product handlers - GET /api/products, GET /api/products/:slug, GET /api/products/:id/images/:imageId/file
 */
import type { Context } from "hono";
import { eq, and, sql, desc } from "drizzle-orm";
import { getDb } from "../db";
import { product, productImage, stockLevel } from "../schema/store";
import { getApiBase, resolveProductImageUrl } from "../lib/api-base";
import type { Env } from "../env";

const PER_PAGE = 12;

function formatPrice(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

export async function getProducts(c: Context) {
  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const sort = url.searchParams.get("sort") || "newest";

  // TODO: shape, category, q filters - requires more complex query building
  // For Phase 1, keep it simple - just list all published products

  const orderBy =
    sort === "price_asc"
      ? product.priceCents
      : sort === "price_desc"
        ? desc(product.priceCents)
        : sort === "name"
          ? product.name
          : desc(product.createdAt);

  const offset = (page - 1) * PER_PAGE;
  const products = await db
    .select()
    .from(product)
    .where(and(eq(product.isArchived, false), eq(product.isPublished, true)))
    .orderBy(orderBy)
    .limit(PER_PAGE + 1)
    .offset(offset);

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(product)
    .where(and(eq(product.isArchived, false), eq(product.isPublished, true)));
  const totalCount = countResult[0]?.count ?? 0;

  const results = await Promise.all(
    products.slice(0, PER_PAGE).map(async (p) => {
      const [mainLevel] = await db
        .select()
        .from(stockLevel)
        .where(and(eq(stockLevel.productId, p.id), eq(stockLevel.locationId, "main")));
      const availableQuantity = mainLevel
        ? (mainLevel.quantity ?? 0) - (mainLevel.reservedQuantity ?? 0)
        : null;

      const [firstImg] = await db
        .select()
        .from(productImage)
        .where(eq(productImage.productId, p.id))
        .orderBy(productImage.sortOrder)
        .limit(1);

      const rawImageUrl = p.image || firstImg?.image || "";
      const apiBase = getApiBase(c as Context<{ Bindings: Env }>);
      const imageUrl = resolveProductImageUrl(apiBase, p.id, firstImg?.id, rawImageUrl);

      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        description: p.description ?? "",
        price_cents: p.priceCents,
        price_formatted: formatPrice(p.priceCents),
        weight_grams: p.weightGrams ?? 500,
        is_active: p.isActive,
        is_limited_drop: p.isLimitedDrop ?? false,
        limited_drop_released_at: p.limitedDropReleasedAt?.toISOString() ?? null,
        image_url: imageUrl,
        created_at: p.createdAt?.toISOString() ?? null,
        is_subscription: p.isSubscription ?? false,
        available_quantity: availableQuantity,
      };
    })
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
    .where(and(eq(product.slug, slug), eq(product.isArchived, false), eq(product.isPublished, true)));

  if (!p) {
    return c.json({ error: "Product not found" }, 404);
  }

  const [mainLevel] = await db
    .select()
    .from(stockLevel)
    .where(and(eq(stockLevel.productId, p.id), eq(stockLevel.locationId, "main")));
  const availableQuantity = mainLevel
    ? (mainLevel.quantity ?? 0) - (mainLevel.reservedQuantity ?? 0)
    : null;

  const images = await db
    .select()
    .from(productImage)
    .where(eq(productImage.productId, p.id))
    .orderBy(productImage.sortOrder);

  const primaryImg = images.find((i) => i.isPrimary) || images[0];
  const rawImageUrl = p.image || primaryImg?.image || "";
  const apiBase = getApiBase(c as Context<{ Bindings: Env }>);
  const imageUrl = resolveProductImageUrl(apiBase, p.id, primaryImg?.id, rawImageUrl);

  return c.json({
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description ?? "",
    price_cents: p.priceCents,
    price_formatted: formatPrice(p.priceCents),
    weight_grams: p.weightGrams ?? 500,
    is_active: p.isActive,
    is_limited_drop: p.isLimitedDrop ?? false,
    limited_drop_released_at: p.limitedDropReleasedAt?.toISOString() ?? null,
    image_url: imageUrl,
    created_at: p.createdAt?.toISOString() ?? null,
    is_subscription: p.isSubscription ?? false,
    available_quantity: availableQuantity,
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
