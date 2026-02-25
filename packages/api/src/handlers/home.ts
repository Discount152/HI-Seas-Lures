/**
 * GET /api/home - Homepage data (featured, highlights, shapes)
 */
import type { Context } from "hono";
import { eq, and, desc, sql } from "drizzle-orm";
import { getDb } from "../db";
import { product, productImage, stockLevel } from "../schema/store";
import { SHAPES } from "../data/shapes";
import { getApiBase, resolveProductImageUrl } from "../lib/api-base";
import type { Env } from "../env";

const FREE_SHIPPING_THRESHOLD_CENTS = 5000;

function formatPrice(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

async function toProductDict(
  c: Context<{ Bindings: Env }>,
  db: ReturnType<typeof getDb>,
  p: { id: number; name: string; slug: string; description: string | null; priceCents: number; weightGrams: number | null; isActive: boolean | null; isLimitedDrop: boolean | null; limitedDropReleasedAt: Date | null; image: string | null; createdAt: Date | null; isSubscription: boolean | null }
) {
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
  const apiBase = getApiBase(c);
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
}

export async function getHome(c: Context<{ Bindings: Env }>) {
  const db = getDb(c.env.DATABASE_URL);

  const baseWhere = and(eq(product.isArchived, false), eq(product.isPublished, true));

  // Featured: 8 newest
  const featuredRows = await db
    .select()
    .from(product)
    .where(baseWhere)
    .orderBy(desc(product.createdAt))
    .limit(8);

  // Limited drop product: 1 random
  const limitedRows = await db
    .select()
    .from(product)
    .where(and(baseWhere, eq(product.isLimitedDrop, true)))
    .orderBy(sql`random()`)
    .limit(1);
  const limited_drop_product =
    limitedRows[0] != null ? await toProductDict(c, db, limitedRows[0]) : null;

  // Highlights new: 8 newest (same as featured)
  const highlights_new = await Promise.all(featuredRows.map((p) => toProductDict(c, db, p)));

  // Highlights limited: 4 random limited
  const limited4 = await db
    .select()
    .from(product)
    .where(and(baseWhere, eq(product.isLimitedDrop, true)))
    .orderBy(sql`random()`)
    .limit(4);
  const highlights_limited = await Promise.all(limited4.map((p) => toProductDict(c, db, p)));

  // Best sellers: 4 random (TODO: order by units sold 14d when order_items available)
  const bestRows = await db
    .select()
    .from(product)
    .where(baseWhere)
    .orderBy(sql`random()`)
    .limit(4);
  const highlights_best_sellers = await Promise.all(bestRows.map((p) => toProductDict(c, db, p)));

  return c.json({
    featured: highlights_new,
    limited_drop_product,
    highlights_new,
    highlights_limited,
    highlights_best_sellers,
    shapes: SHAPES,
    free_shipping_threshold_cents: FREE_SHIPPING_THRESHOLD_CENTS,
    free_shipping_threshold_formatted: formatPrice(FREE_SHIPPING_THRESHOLD_CENTS),
    show_limited_drop: false,
  });
}
