/**
 * GET /api/home - Homepage data (featured, highlights, shapes, resolved pour sections)
 */
import type { Context } from "hono";
import { eq, and, or, desc, sql } from "drizzle-orm";
import { getDb } from "../db";
import { product, productImage, stockLevel } from "../schema/store";
import { SHAPES } from "../data/shapes";
import { getApiBase, resolveProductImageUrl } from "../lib/api-base";
import type { Env } from "../env";

const FREE_SHIPPING_THRESHOLD_CENTS = 5000;
const CURRENT_POUR_COUNT = 3;
const LATEST_POUR_COUNT = 8;

function formatPrice(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

type ProductRow = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  priceCents: number;
  weightGrams: number | null;
  isActive: boolean | null;
  isLimitedDrop: boolean | null;
  limitedDropReleasedAt: Date | null;
  image: string | null;
  createdAt: Date | null;
  isSubscription: boolean | null;
};

const liveCatalogWhere = and(
  eq(product.isArchived, false),
  eq(product.markedForDeletion, false),
  eq(product.isPublished, true)
);

const previouslyAvailableWhere = and(
  eq(product.markedForDeletion, false),
  or(eq(product.isPublished, false), eq(product.isArchived, true))
);

async function toProductDict(
  c: Context<{ Bindings: Env }>,
  db: ReturnType<typeof getDb>,
  p: ProductRow,
  opts: { forceSoldOut?: boolean } = {}
) {
  const [mainLevel] = await db
    .select()
    .from(stockLevel)
    .where(and(eq(stockLevel.productId, p.id), eq(stockLevel.locationId, "main")));
  let availableQuantity = mainLevel
    ? (mainLevel.quantity ?? 0) - (mainLevel.reservedQuantity ?? 0)
    : null;

  if (opts.forceSoldOut) {
    availableQuantity = 0;
  }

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
    is_home_fallback: opts.forceSoldOut ?? false,
  };
}

function dedupeRows(rows: ProductRow[]): ProductRow[] {
  const seen = new Set<number>();
  const out: ProductRow[] = [];
  for (const row of rows) {
    if (!seen.has(row.id)) {
      seen.add(row.id);
      out.push(row);
    }
  }
  return out;
}

function firstNonEmptyRows(...lists: ProductRow[][]): ProductRow[] {
  for (const list of lists) {
    if (list.length > 0) return list;
  }
  return [];
}

async function serializeRows(
  c: Context<{ Bindings: Env }>,
  db: ReturnType<typeof getDb>,
  rows: ProductRow[],
  forceSoldOut: boolean
) {
  return Promise.all(rows.map((p) => toProductDict(c, db, p, { forceSoldOut })));
}

async function fetchPreviouslyAvailable(db: ReturnType<typeof getDb>, limit: number) {
  return db
    .select()
    .from(product)
    .where(previouslyAvailableWhere)
    .orderBy(desc(product.updatedAt), desc(product.createdAt))
    .limit(limit);
}

async function resolveCurrentPour(
  c: Context<{ Bindings: Env }>,
  db: ReturnType<typeof getDb>,
  featuredRows: ProductRow[],
  highlightsNewRows: ProductRow[],
  highlightsLimitedRows: ProductRow[]
) {
  const published = dedupeRows(
    firstNonEmptyRows(featuredRows, highlightsNewRows, highlightsLimitedRows)
  ).slice(0, CURRENT_POUR_COUNT);

  if (published.length > 0) {
    return serializeRows(c, db, published, false);
  }

  const fallbackRows = await fetchPreviouslyAvailable(db, CURRENT_POUR_COUNT);
  return serializeRows(c, db, fallbackRows, true);
}

async function resolveLatestPour(
  c: Context<{ Bindings: Env }>,
  db: ReturnType<typeof getDb>,
  highlightsNewRows: ProductRow[],
  featuredRows: ProductRow[],
  bestSellerRows: ProductRow[]
) {
  const published = dedupeRows(
    [...highlightsNewRows, ...featuredRows, ...bestSellerRows]
  ).slice(0, LATEST_POUR_COUNT);

  if (published.length > 0) {
    return serializeRows(c, db, published, false);
  }

  const fallbackRows = await fetchPreviouslyAvailable(db, LATEST_POUR_COUNT);
  return serializeRows(c, db, fallbackRows, true);
}

export async function getHome(c: Context<{ Bindings: Env }>) {
  const db = getDb(c.env.DATABASE_URL);

  const featuredRows = await db
    .select()
    .from(product)
    .where(liveCatalogWhere)
    .orderBy(desc(product.createdAt))
    .limit(8);

  const limitedRows = await db
    .select()
    .from(product)
    .where(and(liveCatalogWhere, eq(product.isLimitedDrop, true)))
    .orderBy(sql`random()`)
    .limit(1);
  const limited_drop_product =
    limitedRows[0] != null ? await toProductDict(c, db, limitedRows[0]) : null;

  const highlights_new = featuredRows;

  const limited4 = await db
    .select()
    .from(product)
    .where(and(liveCatalogWhere, eq(product.isLimitedDrop, true)))
    .orderBy(sql`random()`)
    .limit(4);
  const highlights_limited = limited4;

  const bestRows = await db
    .select()
    .from(product)
    .where(liveCatalogWhere)
    .orderBy(sql`random()`)
    .limit(4);
  const highlights_best_sellers = bestRows;

  const [current_pour, latest_pour] = await Promise.all([
    resolveCurrentPour(c, db, featuredRows, highlights_new, highlights_limited),
    resolveLatestPour(c, db, highlights_new, featuredRows, highlights_best_sellers),
  ]);

  const highlights_new_serialized = await Promise.all(
    highlights_new.map((p) => toProductDict(c, db, p))
  );
  const highlights_limited_serialized = await Promise.all(
    highlights_limited.map((p) => toProductDict(c, db, p))
  );
  const highlights_best_sellers_serialized = await Promise.all(
    highlights_best_sellers.map((p) => toProductDict(c, db, p))
  );

  return c.json({
    featured: highlights_new_serialized,
    limited_drop_product,
    highlights_new: highlights_new_serialized,
    highlights_limited: highlights_limited_serialized,
    highlights_best_sellers: highlights_best_sellers_serialized,
    current_pour,
    latest_pour,
    shapes: SHAPES,
    free_shipping_threshold_cents: FREE_SHIPPING_THRESHOLD_CENTS,
    free_shipping_threshold_formatted: formatPrice(FREE_SHIPPING_THRESHOLD_CENTS),
    show_limited_drop: false,
  });
}
