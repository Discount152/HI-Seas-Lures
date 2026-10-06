/**
 * Backoffice product handlers - GET /bo/api/products, GET /bo/api/products/:id
 * Requires staff auth.
 */
import type { Context } from "hono";
import { eq, and, sql, desc, asc, or, ilike, inArray, gte } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { getApiBase, resolveProductImageUrl } from "../lib/api-base";
import { requireBoPermission } from "../middleware/bo-auth";
import {
  product,
  productImage,
  productTags,
  productTag,
  productVariant,
  productSkuAlias,
  stockMovement,
  orderItem,
  order,
  stockLevel,
  wishlist,
} from "../schema/store";
import { CATEGORY_BY_SLUG } from "../data/categories";
import type { Env } from "../env";
type R2Bucket = { put: (k: string, v: ArrayBuffer, o?: { httpMetadata?: { contentType?: string } }) => Promise<void>; get: (k: string) => Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string } } | null>; delete: (k: string) => Promise<void> };

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

async function buildProductListWhere(
  db: ReturnType<typeof getDb>,
  url: URL
): Promise<ReturnType<typeof and> | undefined> {
  const conditions: Parameters<typeof and>[0][] = [];
  const q = url.searchParams.get("q")?.trim();
  const isActive = url.searchParams.get("is_active");
  const isPublished = url.searchParams.get("is_published");
  const archived = url.searchParams.get("archived");
  const tag = url.searchParams.get("tag")?.trim();

  if (q) {
    conditions.push(
      or(
        ilike(product.name, `%${q}%`),
        ilike(product.slug, `%${q}%`),
        ilike(product.description ?? "", `%${q}%`),
        ilike(product.sku ?? "", `%${q}%`)
      )!
    );
  }
  const categorySlug = url.searchParams.get("category_slug")?.trim();
  if (categorySlug) {
    const cat = CATEGORY_BY_SLUG[categorySlug];
    if (cat) {
      const kwConditions = cat.keywords.flatMap((kw) => [
        ilike(product.name, `%${kw}%`),
        ilike(product.slug, `%${kw}%`),
      ]);
      conditions.push(or(...kwConditions)!);
    }
  }
  if (isActive === "true") conditions.push(eq(product.isActive, true));
  if (isActive === "false") conditions.push(eq(product.isActive, false));
  if (isPublished === "true") conditions.push(eq(product.isPublished, true));
  if (isPublished === "false") conditions.push(eq(product.isPublished, false));
  if (archived === "true") conditions.push(eq(product.isArchived, true));
  if (archived === "false") conditions.push(eq(product.isArchived, false));

  if (tag) {
    const rows = await db
      .select({ productId: productTags.productId })
      .from(productTags)
      .innerJoin(productTag, eq(productTags.producttagId, productTag.id))
      .where(eq(productTag.slug, tag));
    const ids = rows.map((r) => r.productId);
    if (ids.length > 0) conditions.push(inArray(product.id, ids));
    else conditions.push(eq(product.id, -1)); // no products match tag
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}

export async function getBoProductsList(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_products");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, parseInt(url.searchParams.get("page_size") || String(DEFAULT_PAGE_SIZE), 10) || DEFAULT_PAGE_SIZE)
  );
  const ordering = url.searchParams.get("ordering") || "-updated_at";

  const whereClause = await buildProductListWhere(db, url);
  const orderBy =
    ordering === "name"
      ? asc(product.name)
      : ordering === "-name"
        ? desc(product.name)
        : ordering === "price"
          ? asc(product.priceCents)
          : ordering === "-price"
            ? desc(product.priceCents)
            : ordering === "updated_at"
              ? asc(product.updatedAt)
              : desc(product.updatedAt);

  const offset = (page - 1) * pageSize;

  const products = await db
    .select()
    .from(product)
    .where(whereClause)
    .orderBy(orderBy)
    .limit(pageSize + 1)
    .offset(offset);

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(product)
    .where(whereClause);
  const totalCount = countResult[0]?.count ?? 0;

  const results = await Promise.all(
    products.slice(0, pageSize).map(async (p) => {
      const [firstImg] = await db
        .select()
        .from(productImage)
        .where(eq(productImage.productId, p.id))
        .orderBy(productImage.sortOrder)
        .limit(1);
      const primaryImageUrl = p.image || firstImg?.image || "";

      const [sales] = await db
        .select({
          unitsSold: sql<number>`COALESCE(SUM(${orderItem.quantity}), 0)::int`,
          revenueCents: sql<number>`COALESCE(SUM(${orderItem.lineTotalCents}), 0)::int`,
        })
        .from(orderItem)
        .where(eq(orderItem.productId, p.id));

      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        description: p.description ?? "",
        price_cents: p.priceCents,
        is_active: p.isActive,
        is_archived: p.isArchived,
        marked_for_deletion: p.markedForDeletion ?? false,
        is_published: p.isPublished,
        is_limited_drop: p.isLimitedDrop ?? false,
        limited_drop_released_at: p.limitedDropReleasedAt?.toISOString() ?? null,
        sku: p.sku ?? "",
        weight_grams: p.weightGrams ?? 500,
        vat_rate: p.vatRate ?? 21,
        updated_at: p.updatedAt?.toISOString() ?? null,
        primary_image_url: primaryImageUrl,
        units_sold: sales?.unitsSold ?? 0,
        revenue_cents: sales?.revenueCents ?? 0,
      };
    })
  );

  const numPages = Math.ceil(totalCount / pageSize);

  return c.json({
    results,
    count: totalCount,
    page,
    page_size: pageSize,
    num_pages: numPages,
    has_next: page < numPages,
    has_previous: page > 1,
    next: page < numPages ? page + 1 : null,
    previous: page > 1 ? page - 1 : null,
  });
}

export async function getBoProductDetail(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const productId = parseInt(c.req.param("id"), 10);
  if (isNaN(productId)) return c.json({ error: "Invalid product ID" }, 400);

  const db = getDb(c.env.DATABASE_URL);

  const [p] = await db.select().from(product).where(eq(product.id, productId)).limit(1);

  if (!p) return c.json({ error: "Product not found" }, 404);

  const images = await db
    .select()
    .from(productImage)
    .where(eq(productImage.productId, p.id))
    .orderBy(productImage.sortOrder);

  const primaryImg = images.find((i) => i.isPrimary) || images[0];
  const primaryImageUrl = p.image || primaryImg?.image || "";
  const apiBase = getApiBase(c);
  const imageUrl = (i: { id: number; image: string | null }) =>
    resolveProductImageUrl(apiBase, p.id, i.id, i.image) || "";

  const tags = await db
    .select({
      id: productTag.id,
      name: productTag.name,
      slug: productTag.slug,
      category: productTag.category,
    })
    .from(productTags)
    .innerJoin(productTag, eq(productTags.producttagId, productTag.id))
    .where(eq(productTags.productId, p.id));

  return c.json({
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description ?? "",
    price_cents: p.priceCents,
    is_active: p.isActive,
    is_archived: p.isArchived,
    marked_for_deletion: p.markedForDeletion ?? false,
    is_published: p.isPublished,
    is_limited_drop: p.isLimitedDrop ?? false,
    limited_drop_released_at: p.limitedDropReleasedAt?.toISOString() ?? null,
    sku: p.sku ?? "",
    weight_grams: p.weightGrams ?? 500,
    vat_rate: p.vatRate ?? 21,
    created_at: p.createdAt?.toISOString() ?? null,
    updated_at: p.updatedAt?.toISOString() ?? null,
    primary_image_url: primaryImg ? imageUrl(primaryImg) : (p.image || ""),
    images: images.map((i) => ({
      id: i.id,
      url: imageUrl(i),
      alt_text: i.altText ?? "",
      sort_order: i.sortOrder ?? 0,
      is_primary: i.isPrimary ?? false,
    })),
    tags: tags.map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      category: t.category,
    })),
  });
}

async function toProductDetailJson(
  db: ReturnType<typeof getDb>,
  p: { id: number; name: string; slug: string; description: string | null; priceCents: number; image: string | null; isActive: boolean | null; isArchived: boolean | null; isPublished: boolean | null; isLimitedDrop: boolean | null; limitedDropReleasedAt: Date | null; sku: string | null; weightGrams: number | null; vatRate: number | null; createdAt: Date | null; updatedAt: Date | null },
  apiBase: string
) {
  const images = await db
    .select()
    .from(productImage)
    .where(eq(productImage.productId, p.id))
    .orderBy(productImage.sortOrder);
  const primaryImg = images.find((i) => i.isPrimary) || images[0];
  const primaryImageUrl = resolveProductImageUrl(apiBase, p.id, primaryImg?.id, p.image || primaryImg?.image || "");
  const tags = await db
    .select({ id: productTag.id, name: productTag.name, slug: productTag.slug, category: productTag.category })
    .from(productTags)
    .innerJoin(productTag, eq(productTags.producttagId, productTag.id))
    .where(eq(productTags.productId, p.id));
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description ?? "",
    price_cents: p.priceCents,
    is_active: p.isActive,
    is_archived: p.isArchived,
    marked_for_deletion: (p as { markedForDeletion?: boolean }).markedForDeletion ?? false,
    is_published: p.isPublished,
    is_limited_drop: p.isLimitedDrop ?? false,
    limited_drop_released_at: p.limitedDropReleasedAt?.toISOString() ?? null,
    sku: p.sku ?? "",
    weight_grams: p.weightGrams ?? 500,
    vat_rate: p.vatRate ?? 21,
    created_at: p.createdAt?.toISOString() ?? null,
    updated_at: p.updatedAt?.toISOString() ?? null,
    primary_image_url: primaryImageUrl,
    images: images.map((i) => ({
      id: i.id,
      url: resolveProductImageUrl(apiBase, p.id, i.id, i.image),
      alt_text: i.altText ?? "",
      sort_order: i.sortOrder ?? 0,
      is_primary: i.isPrimary ?? false,
    })),
    tags: tags.map((t) => ({ id: t.id, name: t.name, slug: t.slug, category: t.category })),
  };
}

export async function patchBoProduct(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const productId = parseInt(c.req.param("id"), 10);
  if (isNaN(productId)) return c.json({ error: "Invalid product ID" }, 400);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: "Invalid request body" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  const [p] = await db.select().from(product).where(eq(product.id, productId)).limit(1);
  if (!p) return c.json({ error: "Product not found" }, 404);

  const updates: Record<string, unknown> = {};
  if (body.name != null) updates.name = String(body.name).trim();
  if (body.slug != null) updates.slug = String(body.slug).trim();
  if (body.description != null) updates.description = String(body.description ?? "");
  if (body.price_cents != null) updates.priceCents = Math.max(0, parseInt(String(body.price_cents), 10) || 0);
  if (body.is_active != null) updates.isActive = !!body.is_active;
  if (body.is_published != null) updates.isPublished = !!body.is_published;
  if (body.is_limited_drop != null) updates.isLimitedDrop = !!body.is_limited_drop;
  if (body.sku != null) updates.sku = body.sku === "" || body.sku === null ? null : String(body.sku);
  if (body.weight_grams != null) updates.weightGrams = Math.max(0, parseInt(String(body.weight_grams), 10) || 500);
  if (body.vat_rate != null) updates.vatRate = Math.max(0, Math.min(100, parseInt(String(body.vat_rate), 10) || 21));
  updates.updatedAt = new Date();

  if (Object.keys(updates).length > 1) {
    await db.update(product).set(updates as Record<string, unknown>).where(eq(product.id, productId));
  }

  const [updated] = await db.select().from(product).where(eq(product.id, productId)).limit(1);
  if (!updated) return c.json({ error: "Product not found" }, 404);

  return c.json(await toProductDetailJson(db, updated, getApiBase(c)));
}

export async function postBoProductArchive(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const productId = parseInt(c.req.param("id"), 10);
  if (isNaN(productId)) return c.json({ error: "Invalid product ID" }, 400);

  const db = getDb(c.env.DATABASE_URL);
  const [p] = await db.select().from(product).where(eq(product.id, productId)).limit(1);
  if (!p) return c.json({ error: "Product not found" }, 404);

  await db
    .update(product)
    .set({ isArchived: true, isPublished: false, updatedAt: new Date() })
    .where(eq(product.id, productId));

  const [updated] = await db.select().from(product).where(eq(product.id, productId)).limit(1);
  if (!updated) return c.json({ error: "Product not found" }, 404);

  return c.json(await toProductDetailJson(db, updated, getApiBase(c)));
}

export async function postBoProductUnarchive(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const productId = parseInt(c.req.param("id"), 10);
  if (isNaN(productId)) return c.json({ error: "Invalid product ID" }, 400);

  const db = getDb(c.env.DATABASE_URL);
  const [p] = await db.select().from(product).where(eq(product.id, productId)).limit(1);
  if (!p) return c.json({ error: "Product not found" }, 404);

  await db
    .update(product)
    .set({ isArchived: false, updatedAt: new Date() })
    .where(eq(product.id, productId));

  const [updated] = await db.select().from(product).where(eq(product.id, productId)).limit(1);
  if (!updated) return c.json({ error: "Product not found" }, 404);

  return c.json(await toProductDetailJson(db, updated, getApiBase(c)));
}

export async function postBoProductsBulk(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  let body: { product_ids?: number[]; action?: string };
  try {
    body = (await c.req.json()) as { product_ids?: number[]; action?: string };
  } catch {
    return c.json({ error: "Invalid request body" }, 400);
  }

  const productIds = Array.isArray(body.product_ids) ? body.product_ids.filter((id) => typeof id === "number") : [];
  const action = body.action as string | undefined;

  if (productIds.length === 0) {
    return c.json({ error: "product_ids must be a non-empty array" }, 400);
  }
  if (!action || !["publish", "unpublish", "archive"].includes(action)) {
    return c.json({ error: "Invalid action" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  const errors: string[] = [];
  let updated = 0;
  let skipped = 0;

  for (const productId of productIds) {
    const [p] = await db.select().from(product).where(eq(product.id, productId)).limit(1);
    if (!p) {
      errors.push(`Product ${productId} not found`);
      skipped++;
      continue;
    }
    try {
      if (action === "publish") {
        if (p.isArchived) {
          skipped++;
          continue;
        }
        await db.update(product).set({ isPublished: true, updatedAt: new Date() }).where(eq(product.id, productId));
      } else if (action === "unpublish") {
        await db.update(product).set({ isPublished: false, updatedAt: new Date() }).where(eq(product.id, productId));
      } else if (action === "archive") {
        await db
          .update(product)
          .set({ isArchived: true, isPublished: false, updatedAt: new Date() })
          .where(eq(product.id, productId));
      }
      updated++;
    } catch (e) {
      errors.push(`Product ${productId}: ${String(e)}`);
      skipped++;
    }
  }

  return c.json({ updated, skipped, errors });
}

export async function getBoProductsSummary(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const range = url.searchParams.get("range") || "7d";

  let days = 7;
  if (range === "30d") days = 30;
  else if (range === "90d") days = 90;

  const from = new Date();
  from.setDate(from.getDate() - days);
  from.setHours(0, 0, 0, 0);

  const [activeCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(product)
    .where(eq(product.isActive, true));

  const [publishedCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(product)
    .where(and(eq(product.isActive, true), eq(product.isPublished, true)));

  const salesAgg = await db
    .select({
      productsSold: sql<number>`count(DISTINCT ${orderItem.productId})::int`,
      unitsSold: sql<number>`COALESCE(SUM(${orderItem.quantity}), 0)::int`,
      revenueCents: sql<number>`COALESCE(SUM(${orderItem.lineTotalCents}), 0)::int`,
    })
    .from(orderItem)
    .innerJoin(order, eq(orderItem.orderId, order.id))
    .where(and(gte(order.createdAt, from), eq(order.status, "paid")));

  const topByRevenue = await db
    .select({
      productId: orderItem.productId,
      productName: sql<string>`MAX(${orderItem.productName})`,
      revenueCents: sql<number>`COALESCE(SUM(${orderItem.lineTotalCents}), 0)::int`,
      units: sql<number>`COALESCE(SUM(${orderItem.quantity}), 0)::int`,
    })
    .from(orderItem)
    .innerJoin(order, eq(orderItem.orderId, order.id))
    .where(and(gte(order.createdAt, from), eq(order.status, "paid")))
    .groupBy(orderItem.productId)
    .orderBy(sql`COALESCE(SUM(${orderItem.lineTotalCents}), 0) DESC`)
    .limit(10);

  const topByUnits = await db
    .select({
      productId: orderItem.productId,
      productName: sql<string>`MAX(${orderItem.productName})`,
      units: sql<number>`COALESCE(SUM(${orderItem.quantity}), 0)::int`,
      revenueCents: sql<number>`COALESCE(SUM(${orderItem.lineTotalCents}), 0)::int`,
    })
    .from(orderItem)
    .innerJoin(order, eq(orderItem.orderId, order.id))
    .where(and(gte(order.createdAt, from), eq(order.status, "paid")))
    .groupBy(orderItem.productId)
    .orderBy(sql`COALESCE(SUM(${orderItem.quantity}), 0) DESC`)
    .limit(10);

  const seriesNewProducts = await db
    .select({
      date: sql<string>`DATE(${product.createdAt})::text`,
      count: sql<number>`count(*)::int`,
    })
    .from(product)
    .where(gte(product.createdAt, from))
    .groupBy(sql`DATE(${product.createdAt})`)
    .orderBy(sql`DATE(${product.createdAt})`);

  const stockByProduct = await db
    .select({
      productId: stockLevel.productId,
      totalQty: sql<number>`COALESCE(SUM(${stockLevel.quantity} - ${stockLevel.reservedQuantity}), 0)::int`,
      reorderPoint: sql<number>`MAX(${stockLevel.reorderPoint})::int`,
    })
    .from(stockLevel)
    .groupBy(stockLevel.productId);

  const outOfStockProductIds = new Set(
    stockByProduct.filter((s) => (s.totalQty ?? 0) <= 0).map((s) => s.productId)
  );
  const productsWithNoStock = await db
    .select({ id: product.id })
    .from(product)
    .where(eq(product.isActive, true));
  const noStockIds = productsWithNoStock.filter(
    (p) => !stockByProduct.some((s) => s.productId === p.id)
  ).map((p) => p.id);
  noStockIds.forEach((id) => outOfStockProductIds.add(id));

  const lowStockCount = stockByProduct.filter((s) => {
    const rp = s.reorderPoint ?? 0;
    const qty = s.totalQty ?? 0;
    return rp > 0 && qty > 0 && qty <= rp;
  }).length;

  return c.json({
    kpis: {
      active_products: activeCount?.count ?? 0,
      out_of_stock: outOfStockProductIds.size,
      published: publishedCount?.count ?? 0,
      products_sold: salesAgg[0]?.productsSold ?? 0,
      units_sold: salesAgg[0]?.unitsSold ?? 0,
      revenue_cents: salesAgg[0]?.revenueCents ?? 0,
      low_stock_count: lowStockCount,
    },
    top_by_revenue: topByRevenue.map((r) => ({
      product_id: r.productId,
      product_name: r.productName ?? "",
      revenue_cents: r.revenueCents ?? 0,
      units: r.units ?? 0,
    })),
    top_by_units: topByUnits.map((r) => ({
      product_id: r.productId,
      product_name: r.productName ?? "",
      units: r.units ?? 0,
      revenue_cents: r.revenueCents ?? 0,
    })),
    series_new_products: seriesNewProducts.map((s) => ({
      date: s.date,
      count: s.count ?? 0,
    })),
  });
}

function escapeCsv(val: string | number | boolean | null | undefined): string {
  if (val == null) return "";
  const s = String(val);
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function getBoProductsExportCsv(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const ordering = url.searchParams.get("ordering") || "-updated_at";
  const whereClause = await buildProductListWhere(db, url);
  const orderBy =
    ordering === "name"
      ? asc(product.name)
      : ordering === "-name"
        ? desc(product.name)
        : ordering === "price"
          ? asc(product.priceCents)
          : ordering === "-price"
            ? desc(product.priceCents)
            : ordering === "updated_at"
              ? asc(product.updatedAt)
              : desc(product.updatedAt);

  const products = await db
    .select()
    .from(product)
    .where(whereClause)
    .orderBy(orderBy)
    .limit(10000);

  const header = "id,name,slug,price_cents,is_active,is_archived,is_published,sku,weight_grams,vat_rate,updated_at";

  const rows = products.map((p) =>
    [
      p.id,
      p.name,
      p.slug,
      p.priceCents,
      p.isActive,
      p.isArchived,
      p.isPublished ?? false,
      p.sku ?? "",
      p.weightGrams ?? 500,
      p.vatRate ?? 21,
      p.updatedAt?.toISOString().slice(0, 19) ?? "",
    ]
      .map(escapeCsv)
      .join(",")
  );

  const csv = [header, ...rows].join("\r\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="products-export-${new Date().toISOString().split("T")[0]}.csv"`,
    },
  });
}

export async function postBoProductImagesUpload(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const productId = parseInt(c.req.param("id"), 10);
  if (isNaN(productId)) return c.json({ detail: "not found", code: "not_found" }, 404);

  const env = c.env as Env;
  if (!env.R2_BUCKET) {
    return c.json(
      { detail: "Product image upload requires R2. Configure R2_BUCKET in wrangler.toml.", code: "r2_required" },
      501
    );
  }

  const db = getDb(c.env.DATABASE_URL);
  const [p] = await db.select().from(product).where(eq(product.id, productId)).limit(1);
  if (!p) return c.json({ detail: "not found", code: "not_found" }, 404);

  const formData = await c.req.formData();
  const files = (formData.getAll("files") as (string | File)[])
    .concat(formData.getAll("file") as (string | File)[])
    .filter((f): f is File => typeof f !== "string");
  if (files.length === 0) {
    return c.json({ detail: "no files provided", code: "no_files" }, 400);
  }

  const [maxOrder] = await db
    .select({ m: sql<number>`COALESCE(MAX(${productImage.sortOrder}), -1)` })
    .from(productImage)
    .where(eq(productImage.productId, productId));
  let nextOrder = (maxOrder?.m ?? -1) + 1;
  const setFirstPrimary = !(await db.select().from(productImage).where(eq(productImage.productId, productId)).limit(1)).length;

  const base = getApiBase(c);
  const inserted: { id: number; url: string; alt_text: string; sort_order: number; is_primary: boolean }[] = [];

  for (const file of files) {
    const ext = (file.name || "").split(".").pop()?.toLowerCase() || "jpg";
    const safeExt = ["jpg", "jpeg", "png", "gif", "webp"].includes(ext) ? ext : "jpg";
    const key = `bo/products/gallery/${productId}_${crypto.randomUUID().slice(0, 8)}.${safeExt}`;

    const arrayBuffer = await file.arrayBuffer();
    await env.R2_BUCKET.put(key, arrayBuffer, {
      httpMetadata: { contentType: file.type || "image/jpeg" },
    });

    const [row] = await db
      .insert(productImage)
      .values({
        productId,
        image: key,
        sortOrder: nextOrder,
        isPrimary: setFirstPrimary && inserted.length === 0,
        createdAt: new Date(),
      })
      .returning({ id: productImage.id, sortOrder: productImage.sortOrder, isPrimary: productImage.isPrimary });

    if (row) {
      inserted.push({
        id: row.id,
        url: resolveProductImageUrl(base, productId, row.id, key),
        alt_text: "",
        sort_order: row.sortOrder ?? nextOrder,
        is_primary: row.isPrimary ?? false,
      });
    }
    nextOrder++;
  }

  const images = await db
    .select()
    .from(productImage)
    .where(eq(productImage.productId, productId))
    .orderBy(productImage.sortOrder, productImage.id);

  const primaryImg = images.find((i) => i.isPrimary) || images[0];
  const primaryUrl = resolveProductImageUrl(base, productId, primaryImg?.id, p.image || primaryImg?.image || "");

  return c.json(
    {
      images: images.map((i) => ({
        id: i.id,
        url: resolveProductImageUrl(base, productId, i.id, i.image),
        alt_text: i.altText ?? "",
        sort_order: i.sortOrder ?? 0,
        is_primary: i.isPrimary ?? false,
      })),
      primary_image_url: primaryUrl,
    },
    201
  );
}

export async function patchBoProductImage(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const productId = parseInt(c.req.param("id"), 10);
  const imageId = parseInt(c.req.param("imageId"), 10);
  if (isNaN(productId) || isNaN(imageId)) return c.json({ detail: "not found", code: "not_found" }, 404);

  let body: { sort_order?: number; is_primary?: boolean; alt_text?: string };
  try {
    body = (await c.req.json()) as typeof body;
  } catch {
    return c.json({ detail: "invalid JSON", code: "invalid_json" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  const [img] = await db
    .select()
    .from(productImage)
    .where(and(eq(productImage.productId, productId), eq(productImage.id, imageId)))
    .limit(1);

  if (!img) return c.json({ detail: "image not found", code: "not_found" }, 404);

  const updates: Record<string, unknown> = {};
  if (body.sort_order !== undefined) {
    const so = parseInt(String(body.sort_order), 10);
    if (so < 0) return c.json({ detail: "sort_order must be >= 0", code: "invalid_sort_order" }, 400);
    updates.sortOrder = so;
  }
  if (body.alt_text !== undefined) updates.altText = String(body.alt_text ?? "").slice(0, 200);
  if (body.is_primary === true) {
    await db.update(productImage).set({ isPrimary: false }).where(eq(productImage.productId, productId));
    updates.isPrimary = true;
  }

  if (Object.keys(updates).length > 0) {
    await db.update(productImage).set(updates).where(eq(productImage.id, imageId));
  }

  const [updated] = await db
    .select()
    .from(productImage)
    .where(eq(productImage.id, imageId))
    .limit(1);

  if (!updated) return c.json({ detail: "image not found", code: "not_found" }, 404);

  const base = getApiBase(c);
  const url = resolveProductImageUrl(base, productId, updated.id, updated.image);

  return c.json({
    id: updated.id,
    url,
    alt_text: updated.altText ?? "",
    sort_order: updated.sortOrder ?? 0,
    is_primary: updated.isPrimary ?? false,
  });
}

export async function deleteBoProductImage(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const productId = parseInt(c.req.param("id"), 10);
  const imageId = parseInt(c.req.param("imageId"), 10);
  if (isNaN(productId) || isNaN(imageId)) return c.json({ detail: "not found", code: "not_found" }, 404);

  const db = getDb(c.env.DATABASE_URL);
  const [img] = await db
    .select()
    .from(productImage)
    .where(and(eq(productImage.productId, productId), eq(productImage.id, imageId)))
    .limit(1);

  if (!img) return c.json({ detail: "image not found", code: "not_found" }, 404);

  const wasPrimary = img.isPrimary;
  const r2Key = img.image.startsWith("bo/") ? img.image : null;

  await db.delete(productImage).where(eq(productImage.id, imageId));

  if (wasPrimary) {
    const [first] = await db
      .select()
      .from(productImage)
      .where(eq(productImage.productId, productId))
      .orderBy(productImage.sortOrder, productImage.id)
      .limit(1);
    if (first) {
      await db.update(productImage).set({ isPrimary: true }).where(eq(productImage.id, first.id));
    }
  }

  const env = c.env as Env;
  if (r2Key && env.R2_BUCKET) {
    try {
      await env.R2_BUCKET.delete(r2Key);
    } catch {
      /* ignore */
    }
  }

  return c.json({ status: "deleted" }, 200);
}

export async function getBoProductImageFile(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const productId = parseInt(c.req.param("id"), 10);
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

  const env = c.env as Env;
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
