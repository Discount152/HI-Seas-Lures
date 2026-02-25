/**
 * Shared product serialization for API responses.
 * Converts DB product rows to API response shape.
 */
import type { Context } from "hono";
import { eq, and } from "drizzle-orm";
import { getDb } from "../db";
import { product, productImage, productVariant, stockLevel } from "../schema/store";
import { getApiBase, resolveProductImageUrl } from "./api-base";
import type { Env } from "../env";

function formatPrice(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

type ProductRow = typeof product.$inferSelect;

export async function toProductDict(
  c: Context,
  p: ProductRow,
  opts: { includeGallery?: boolean; includeVariants?: boolean } = {}
) {
  const db = getDb(c.env.DATABASE_URL);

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

  const base = {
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

  if (opts.includeGallery && images.length > 0) {
    return {
      ...base,
      images: images.map((i) => ({
        id: i.id,
        url: resolveProductImageUrl(apiBase, p.id, i.id, i.image),
        alt: i.altText ?? p.name,
        sort_order: i.sortOrder,
        is_primary: i.isPrimary,
      })),
    };
  }

  if (opts.includeVariants) {
    const variants = await db
      .select()
      .from(productVariant)
      .where(eq(productVariant.productId, p.id))
      .orderBy(productVariant.sortOrder);
    return {
      ...base,
      variants: variants.map((v) => ({
        id: v.id,
        color_name: v.colorName,
        color_hex: v.colorHex ?? "",
        image_url: v.image ?? "",
        is_default: v.isDefault ?? false,
      })),
    };
  }

  return base;
}
