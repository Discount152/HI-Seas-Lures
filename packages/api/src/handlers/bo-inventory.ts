/**
 * Backoffice inventory handlers.
 * Requires staff auth (view_inventory for GET, manage_inventory for POST).
 */
import type { Context } from "hono";
import { eq, and, sql, desc, asc, gte, lte, or, ilike } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import {
  product,
  stockLevel,
  stockMovement,
  productSkuAlias,
} from "../schema/store";
import type { Env } from "../env";

const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;
const VALID_MOVEMENT_TYPES = [
  "adjustment",
  "sale",
  "cycle_count",
  "receipt",
  "return",
  "transfer",
  "damage",
];

async function resolveProduct(
  db: ReturnType<typeof getDb>,
  sku?: string,
  productId?: number
): Promise<{ id: number; name: string; slug: string; sku: string | null; priceCents: number; isActive: boolean | null } | null> {
  if (sku) {
    const skuNorm = sku.trim().toUpperCase();
    const [bySku] = await db
      .select()
      .from(product)
      .where(sql`UPPER(${product.sku}) = ${skuNorm}`)
      .limit(1);
    if (bySku) {
      if (productId && bySku.id !== productId) return null;
      return bySku;
    }
    const [byAlias] = await db
      .select({
        id: product.id,
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        priceCents: product.priceCents,
        isActive: product.isActive,
      })
      .from(productSkuAlias)
      .innerJoin(product, eq(productSkuAlias.productId, product.id))
      .where(and(sql`UPPER(${productSkuAlias.sku}) = ${skuNorm}`, eq(productSkuAlias.isActive, true)))
      .limit(1);
    if (byAlias) {
      if (productId && byAlias.id !== productId) return null;
      return byAlias;
    }
    return null;
  }
  if (productId) {
    const [p] = await db.select().from(product).where(eq(product.id, productId)).limit(1);
    return p ?? null;
  }
  return null;
}

export async function getBoInventoryLookup(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const url = new URL(c.req.url);
  const sku = url.searchParams.get("sku")?.trim();
  const productIdStr = url.searchParams.get("product_id")?.trim();
  const locationId = url.searchParams.get("location_id")?.trim() || "main";

  if (!sku && !productIdStr) {
    return c.json(
      { detail: "Either sku or product_id must be provided", code: "invalid_payload" },
      400
    );
  }

  const db = getDb(c.env.DATABASE_URL);
  const productId = productIdStr ? parseInt(productIdStr, 10) : undefined;
  const p = await resolveProduct(db, sku || undefined, productId);

  if (!p) {
    return c.json({ detail: "Product not found", code: "product_not_found" }, 404);
  }

  const [level] = await db
    .select()
    .from(stockLevel)
    .where(and(eq(stockLevel.productId, p.id), eq(stockLevel.locationId, locationId)))
    .limit(1);

  let levelRow = level;
  if (!levelRow) {
    const [inserted] = await db
      .insert(stockLevel)
      .values({ productId: p.id, locationId, quantity: 0, createdAt: new Date(), updatedAt: new Date() })
      .returning();
    levelRow = inserted!;
  }

  const qty = levelRow?.quantity ?? 0;
  const reserved = levelRow?.reservedQuantity ?? 0;
  const available = qty - reserved;

  return c.json({
    product: {
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      price_cents: p.priceCents ?? 0,
      is_active: p.isActive ?? true,
    },
    stock_level: {
      quantity: qty,
      available_quantity: available,
      reserved_quantity: reserved,
      reorder_point: levelRow?.reorderPoint ?? null,
      reorder_quantity: levelRow?.reorderQuantity ?? null,
      last_movement_at: levelRow?.lastMovementAt?.toISOString() ?? null,
      location_id: levelRow?.locationId ?? locationId,
    },
    location_id: locationId,
  });
}

export async function getBoInventoryLevels(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const q = url.searchParams.get("q")?.trim();
  const locationId = url.searchParams.get("location_id")?.trim();
  const isActive = url.searchParams.get("is_active");
  const lowStock = url.searchParams.get("low_stock") === "1";
  const negative = url.searchParams.get("negative") === "1";
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, parseInt(url.searchParams.get("page_size") || String(DEFAULT_PAGE_SIZE), 10) || DEFAULT_PAGE_SIZE)
  );
  const ordering = url.searchParams.get("ordering") || "-last_movement_at";

  const conditions: ReturnType<typeof eq>[] = [];
  if (locationId) conditions.push(eq(stockLevel.locationId, locationId));
  if (isActive === "true") conditions.push(eq(product.isActive, true));
  if (isActive === "false") conditions.push(eq(product.isActive, false));
  if (lowStock) conditions.push(sql`${stockLevel.reorderPoint} IS NOT NULL AND ${stockLevel.quantity} <= ${stockLevel.reorderPoint}`);
  if (negative) conditions.push(sql`${stockLevel.quantity} < 0`);

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const orderBy =
    ordering === "quantity"
      ? asc(stockLevel.quantity)
      : ordering === "-quantity"
        ? desc(stockLevel.quantity)
        : ordering === "product__name"
          ? asc(product.name)
          : ordering === "-product__name"
            ? desc(product.name)
            : ordering === "last_movement_at"
              ? asc(stockLevel.lastMovementAt)
              : desc(stockLevel.lastMovementAt);

  const searchCond = q
    ? or(ilike(product.name, `%${q}%`), ilike(product.slug, `%${q}%`), ilike(product.sku, `%${q}%`))!
    : undefined;
  const fullWhere = and(whereClause ?? sql`1=1`, searchCond);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(stockLevel)
    .innerJoin(product, eq(stockLevel.productId, product.id))
    .where(fullWhere ?? sql`1=1`);

  const totalCount = countRow?.count ?? 0;

  const levels = await db
    .select({
      id: stockLevel.id,
      productId: stockLevel.productId,
      productName: product.name,
      productSlug: product.slug,
      productSku: product.sku,
      productIsActive: product.isActive,
      locationId: stockLevel.locationId,
      quantity: stockLevel.quantity,
      reservedQuantity: stockLevel.reservedQuantity,
      reorderPoint: stockLevel.reorderPoint,
      reorderQuantity: stockLevel.reorderQuantity,
      lastMovementAt: stockLevel.lastMovementAt,
    })
    .from(stockLevel)
    .innerJoin(product, eq(stockLevel.productId, product.id))
    .where(fullWhere ?? sql`1=1`)
    .orderBy(orderBy)
    .limit(pageSize + 1)
    .offset((page - 1) * pageSize);

  const results = levels.slice(0, pageSize).map((l) => {
    const qty = l.quantity ?? 0;
    const reserved = l.reservedQuantity ?? 0;
    const reorderPoint = l.reorderPoint;
    const isLowStock = reorderPoint != null && qty <= reorderPoint;
    return {
      id: l.id,
      product: {
        id: l.productId,
        name: l.productName,
        slug: l.productSlug,
        sku: l.productSku,
        is_active: l.productIsActive ?? true,
      },
      location_id: l.locationId ?? "main",
      quantity: qty,
      available_quantity: qty - reserved,
      reserved_quantity: reserved,
      reorder_point: reorderPoint,
      reorder_quantity: l.reorderQuantity,
      last_movement_at: l.lastMovementAt?.toISOString() ?? null,
      is_low_stock: isLowStock,
    };
  });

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

export async function getBoInventoryMovements(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const productIdStr = url.searchParams.get("product_id")?.trim();
  const sku = url.searchParams.get("sku")?.trim();
  const movementType = url.searchParams.get("movement_type")?.trim();
  const locationId = url.searchParams.get("location_id")?.trim();
  const referenceType = url.searchParams.get("reference_type")?.trim();
  const referenceId = url.searchParams.get("reference_id")?.trim();
  const dateFrom = url.searchParams.get("date_from");
  const dateTo = url.searchParams.get("date_to");
  const userIdStr = url.searchParams.get("user_id")?.trim();
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, parseInt(url.searchParams.get("page_size") || String(DEFAULT_PAGE_SIZE), 10) || DEFAULT_PAGE_SIZE)
  );
  const ordering = url.searchParams.get("ordering") || "-created_at";

  const today = new Date();
  const defaultFrom = new Date(today);
  defaultFrom.setDate(defaultFrom.getDate() - 30);
  defaultFrom.setHours(0, 0, 0, 0);
  const defaultTo = new Date(today);
  defaultTo.setHours(23, 59, 59, 999);

  const startDt = dateFrom ? new Date(dateFrom) : defaultFrom;
  const endDt = dateTo ? new Date(dateTo) : defaultTo;
  if (isNaN(startDt.getTime())) startDt.setTime(defaultFrom.getTime());
  if (isNaN(endDt.getTime())) endDt.setTime(defaultTo.getTime());

  const conditions: ReturnType<typeof eq>[] = [
    gte(stockMovement.createdAt, startDt),
    lte(stockMovement.createdAt, endDt),
  ];
  if (productIdStr) {
    const pid = parseInt(productIdStr, 10);
    if (!isNaN(pid)) conditions.push(eq(stockMovement.productId, pid));
  }
  if (sku) {
    const [p] = await db.select({ id: product.id }).from(product).where(eq(product.sku, sku)).limit(1);
    if (p) conditions.push(eq(stockMovement.productId, p.id));
  }
  if (movementType) conditions.push(eq(stockMovement.movementType, movementType));
  if (locationId) conditions.push(eq(stockMovement.locationId, locationId));
  if (referenceType) conditions.push(eq(stockMovement.referenceType, referenceType));
  if (referenceId) conditions.push(eq(stockMovement.referenceId, referenceId));
  if (userIdStr) {
    const uid = parseInt(userIdStr, 10);
    if (!isNaN(uid)) conditions.push(eq(stockMovement.userId, uid));
  }

  const whereClause = and(...conditions);
  const orderBy =
    ordering === "created_at"
      ? asc(stockMovement.createdAt)
      : ordering === "quantity_delta"
        ? asc(stockMovement.quantityDelta)
        : ordering === "-quantity_delta"
          ? desc(stockMovement.quantityDelta)
          : desc(stockMovement.createdAt);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(stockMovement)
    .where(whereClause);

  const movements = await db
    .select({
      movementId: stockMovement.movementId,
      productId: stockMovement.productId,
      productName: product.name,
      productSku: product.sku,
      movementType: stockMovement.movementType,
      quantityDelta: stockMovement.quantityDelta,
      quantityBefore: stockMovement.quantityBefore,
      quantityAfter: stockMovement.quantityAfter,
      locationId: stockMovement.locationId,
      referenceType: stockMovement.referenceType,
      referenceId: stockMovement.referenceId,
      userId: stockMovement.userId,
      notes: stockMovement.notes,
      createdAt: stockMovement.createdAt,
    })
    .from(stockMovement)
    .innerJoin(product, eq(stockMovement.productId, product.id))
    .where(whereClause)
    .orderBy(orderBy)
    .limit(pageSize + 1)
    .offset((page - 1) * pageSize);

  const totalCount = countRow?.count ?? 0;
  const numPages = Math.ceil(totalCount / pageSize);

  const results = movements.slice(0, pageSize).map((m) => ({
    movement_id: m.movementId,
    product: { id: m.productId, name: m.productName, sku: m.productSku },
    movement_type: m.movementType,
    quantity_delta: m.quantityDelta ?? 0,
    quantity_before: m.quantityBefore ?? 0,
    quantity_after: m.quantityAfter ?? 0,
    location_id: m.locationId ?? "main",
    reference_type: m.referenceType,
    reference_id: m.referenceId,
    user: m.userId ? { id: m.userId, email: "" } : null,
    notes: m.notes ?? "",
    created_at: m.createdAt?.toISOString() ?? "",
  }));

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

export async function getBoInventoryMovementDetail(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const movementId = c.req.param("movementId");
  if (!movementId) return c.json({ detail: "Invalid movement_id format", code: "invalid_movement_id" }, 400);

  const db = getDb(c.env.DATABASE_URL);

  const [m] = await db
    .select({
      movementId: stockMovement.movementId,
      productId: stockMovement.productId,
      productName: product.name,
      productSku: product.sku,
      movementType: stockMovement.movementType,
      quantityDelta: stockMovement.quantityDelta,
      quantityBefore: stockMovement.quantityBefore,
      quantityAfter: stockMovement.quantityAfter,
      locationId: stockMovement.locationId,
      referenceType: stockMovement.referenceType,
      referenceId: stockMovement.referenceId,
      userId: stockMovement.userId,
      notes: stockMovement.notes,
      createdAt: stockMovement.createdAt,
      stockLevelId: stockMovement.stockLevelId,
    })
    .from(stockMovement)
    .innerJoin(product, eq(stockMovement.productId, product.id))
    .where(eq(stockMovement.movementId, movementId))
    .limit(1);

  if (!m) return c.json({ detail: "Movement not found", code: "not_found" }, 404);

  let stockLevelData: { id: number; quantity: number; location_id: string } | null = null;
  if (m.stockLevelId) {
    const [sl] = await db
      .select()
      .from(stockLevel)
      .where(eq(stockLevel.id, m.stockLevelId))
      .limit(1);
    if (sl) stockLevelData = { id: sl.id, quantity: sl.quantity ?? 0, location_id: sl.locationId ?? "main" };
  }

  return c.json({
    movement_id: m.movementId,
    product: { id: m.productId, name: m.productName, sku: m.productSku },
    movement_type: m.movementType,
    quantity_delta: m.quantityDelta ?? 0,
    quantity_before: m.quantityBefore ?? 0,
    quantity_after: m.quantityAfter ?? 0,
    location_id: m.locationId ?? "main",
    reference_type: m.referenceType,
    reference_id: m.referenceId,
    user: m.userId ? { id: m.userId, email: "" } : null,
    notes: m.notes ?? "",
    created_at: m.createdAt?.toISOString() ?? "",
    stock_level: stockLevelData,
  });
}

export async function getBoInventorySummary(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const locationId = url.searchParams.get("location_id")?.trim() || "main";

  const [totalSkusRow] = await db
    .select({ count: sql<number>`count(DISTINCT ${stockLevel.productId})::int` })
    .from(stockLevel)
    .where(eq(stockLevel.locationId, locationId));

  const [valueRow] = await db
    .select({
      val: sql<number>`COALESCE(SUM(${stockLevel.quantity} * ${product.priceCents}), 0)::int`,
    })
    .from(stockLevel)
    .innerJoin(product, eq(stockLevel.productId, product.id))
    .where(and(eq(stockLevel.locationId, locationId), eq(product.isActive, true)));

  const [lowStockRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(stockLevel)
    .where(
      and(
        eq(stockLevel.locationId, locationId),
        sql`${stockLevel.reorderPoint} IS NOT NULL`,
        sql`${stockLevel.quantity} <= ${stockLevel.reorderPoint}`
      )
    );

  const [negativeRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(stockLevel)
    .where(and(eq(stockLevel.locationId, locationId), sql`${stockLevel.quantity} < 0`));

  const last24h = new Date();
  last24h.setHours(last24h.getHours() - 24);
  const [movements24hRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(stockMovement)
    .where(and(eq(stockMovement.locationId, locationId), gte(stockMovement.createdAt, last24h)));

  const last7d = new Date();
  last7d.setDate(last7d.getDate() - 7);
  const movementsByTypeRows = await db
    .select({
      movementType: stockMovement.movementType,
      cnt: sql<number>`count(*)::int`,
    })
    .from(stockMovement)
    .where(and(eq(stockMovement.locationId, locationId), gte(stockMovement.createdAt, last7d)))
    .groupBy(stockMovement.movementType);

  const movementsByType: Record<string, number> = {};
  for (const r of movementsByTypeRows) {
    if (r.movementType) movementsByType[r.movementType] = r.cnt ?? 0;
  }

  const topMoved = await db
    .select({
      productId: stockMovement.productId,
      productName: product.name,
      productSku: product.sku,
      movementCount: sql<number>`count(*)::int`,
    })
    .from(stockMovement)
    .innerJoin(product, eq(stockMovement.productId, product.id))
    .where(and(eq(stockMovement.locationId, locationId), gte(stockMovement.createdAt, last7d)))
    .groupBy(stockMovement.productId, product.name, product.sku)
    .orderBy(desc(sql`count(*)`))
    .limit(10);

  const recentMovements = await db
    .select({
      movementId: stockMovement.movementId,
      productName: product.name,
      productSku: product.sku,
      movementType: stockMovement.movementType,
      quantityDelta: stockMovement.quantityDelta,
      createdAt: stockMovement.createdAt,
      userId: stockMovement.userId,
    })
    .from(stockMovement)
    .innerJoin(product, eq(stockMovement.productId, product.id))
    .where(eq(stockMovement.locationId, locationId))
    .orderBy(desc(stockMovement.createdAt))
    .limit(10);

  return c.json({
    location_id: locationId,
    total_skus: totalSkusRow?.count ?? 0,
    inventory_value_cents: valueRow?.val ?? 0,
    low_stock_count: lowStockRow?.count ?? 0,
    negative_stock_count: negativeRow?.count ?? 0,
    movements_last_24h: movements24hRow?.count ?? 0,
    movements_by_type: movementsByType,
    top_moved_products: topMoved.map((t) => ({
      product_id: t.productId,
      product_name: t.productName,
      product_sku: t.productSku,
      movement_count: t.movementCount ?? 0,
    })),
    recent_movements: recentMovements.map((r) => ({
      movement_id: r.movementId,
      product_name: r.productName,
      product_sku: r.productSku,
      movement_type: r.movementType,
      quantity_delta: r.quantityDelta ?? 0,
      created_at: r.createdAt?.toISOString() ?? "",
      user_name: r.userId ? null : null,
    })),
  });
}

export async function getBoInventoryLevelsExportCsv(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const q = url.searchParams.get("q")?.trim();
  const locationId = url.searchParams.get("location_id")?.trim();
  const isActive = url.searchParams.get("is_active");
  const lowStock = url.searchParams.get("low_stock") === "1";
  const negative = url.searchParams.get("negative") === "1";
  const ordering = url.searchParams.get("ordering") || "-last_movement_at";

  const conditions: ReturnType<typeof eq>[] = [];
  if (locationId) conditions.push(eq(stockLevel.locationId, locationId));
  if (isActive === "true") conditions.push(eq(product.isActive, true));
  if (isActive === "false") conditions.push(eq(product.isActive, false));
  if (lowStock) conditions.push(sql`${stockLevel.reorderPoint} IS NOT NULL AND ${stockLevel.quantity} <= ${stockLevel.reorderPoint}`);
  if (negative) conditions.push(sql`${stockLevel.quantity} < 0`);

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const searchCond = q
    ? or(ilike(product.name, `%${q}%`), ilike(product.slug, `%${q}%`), ilike(product.sku, `%${q}%`))!
    : undefined;
  const fullWhere = and(whereClause ?? sql`1=1`, searchCond);
  const orderBy =
    ordering === "-last_movement_at" ? desc(stockLevel.lastMovementAt) : asc(stockLevel.lastMovementAt);

  const levels = await db
    .select({
      productName: product.name,
      productSku: product.sku,
      productIsActive: product.isActive,
      locationId: stockLevel.locationId,
      quantity: stockLevel.quantity,
      reservedQuantity: stockLevel.reservedQuantity,
      reorderPoint: stockLevel.reorderPoint,
      reorderQuantity: stockLevel.reorderQuantity,
      lastMovementAt: stockLevel.lastMovementAt,
    })
    .from(stockLevel)
    .innerJoin(product, eq(stockLevel.productId, product.id))
    .where(fullWhere ?? sql`1=1`)
    .orderBy(orderBy)
    .limit(5000);

  const rows = levels.map((l) => {
    const qty = l.quantity ?? 0;
    const reserved = l.reservedQuantity ?? 0;
    const available = qty - reserved;
    return [
      `"${(l.productName ?? "").replace(/"/g, '""')}"`,
      `"${(l.productSku ?? "").replace(/"/g, '""')}"`,
      l.productIsActive ?? true,
      l.locationId ?? "main",
      qty,
      available,
      reserved,
      l.reorderPoint ?? "",
      l.reorderQuantity ?? "",
      l.lastMovementAt?.toISOString() ?? "",
    ].join(",");
  });

  const csv = "Product,SKU,Active,Location,Quantity,Available,Reserved,Reorder Point,Reorder Qty,Last Movement\n" + rows.join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="stock_levels_export.csv"',
    },
  });
}

export async function getBoInventoryMovementsExportCsv(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const productIdStr = url.searchParams.get("product_id")?.trim();
  const sku = url.searchParams.get("sku")?.trim();
  const movementType = url.searchParams.get("movement_type")?.trim();
  const locationId = url.searchParams.get("location_id")?.trim();
  const dateFrom = url.searchParams.get("date_from");
  const dateTo = url.searchParams.get("date_to");

  const today = new Date();
  const defaultFrom = new Date(today);
  defaultFrom.setDate(defaultFrom.getDate() - 30);
  defaultFrom.setHours(0, 0, 0, 0);
  const defaultTo = new Date(today);
  defaultTo.setHours(23, 59, 59, 999);

  const startDt = dateFrom ? new Date(dateFrom) : defaultFrom;
  const endDt = dateTo ? new Date(dateTo) : defaultTo;

  const conditions: ReturnType<typeof eq>[] = [
    gte(stockMovement.createdAt, startDt),
    lte(stockMovement.createdAt, endDt),
  ];
  if (productIdStr) {
    const pid = parseInt(productIdStr, 10);
    if (!isNaN(pid)) conditions.push(eq(stockMovement.productId, pid));
  }
  if (sku) {
    const [p] = await db.select({ id: product.id }).from(product).where(eq(product.sku, sku)).limit(1);
    if (p) conditions.push(eq(stockMovement.productId, p.id));
  }
  if (movementType) conditions.push(eq(stockMovement.movementType, movementType));
  if (locationId) conditions.push(eq(stockMovement.locationId, locationId));

  const movements = await db
    .select({
      movementId: stockMovement.movementId,
      productName: product.name,
      productSku: product.sku,
      movementType: stockMovement.movementType,
      quantityDelta: stockMovement.quantityDelta,
      quantityBefore: stockMovement.quantityBefore,
      quantityAfter: stockMovement.quantityAfter,
      locationId: stockMovement.locationId,
      referenceType: stockMovement.referenceType,
      referenceId: stockMovement.referenceId,
      userId: stockMovement.userId,
      notes: stockMovement.notes,
      createdAt: stockMovement.createdAt,
    })
    .from(stockMovement)
    .innerJoin(product, eq(stockMovement.productId, product.id))
    .where(and(...conditions))
    .orderBy(desc(stockMovement.createdAt))
    .limit(5000);

  const rows = movements.map((m) =>
    [
      m.movementId,
      `"${(m.productName ?? "").replace(/"/g, '""')}"`,
      `"${(m.productSku ?? "").replace(/"/g, '""')}"`,
      m.movementType,
      m.quantityDelta ?? 0,
      m.quantityBefore ?? 0,
      m.quantityAfter ?? 0,
      m.locationId ?? "main",
      m.referenceType ?? "",
      m.referenceId ?? "",
      "",
      `"${(m.notes ?? "").replace(/"/g, "'")}"`,
      m.createdAt?.toISOString() ?? "",
    ].join(",")
  );

  const csv =
    "Movement ID,Product,SKU,Type,Quantity Delta,Qty Before,Qty After,Location,Reference Type,Reference ID,User,Notes,Created At\n" +
    rows.join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="stock_movements_export.csv"',
    },
  });
}

export async function getBoInventoryLabelsPdf(c: Context<{ Bindings: Env }>) {
  return c.json(
    {
      detail: "Labels PDF generation requires a PDF library. Implement with @pdf-lib + qrcode.",
      code: "not_implemented",
    },
    501
  );
}

export async function postBoInventoryMovementCreate(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  let body: {
    sku?: string;
    product_id?: number;
    movement_type?: string;
    quantity_delta?: number;
    counted_quantity?: number;
    location_id?: string;
    reference_type?: string;
    reference_id?: string;
    notes?: string;
    movement_id?: string;
  };
  try {
    body = (await c.req.json()) as typeof body;
  } catch {
    return c.json({ detail: "invalid JSON", code: "invalid_json" }, 400);
  }

  const sku = body.sku?.trim();
  const productId = body.product_id;
  const movementType = (body.movement_type ?? "").trim();
  const quantityDelta = body.quantity_delta;
  const countedQuantity = body.counted_quantity;
  const locationId = (body.location_id ?? "main").trim();
  const referenceType = body.reference_type?.trim() || null;
  const referenceId = body.reference_id?.trim() || null;
  const notes = body.notes?.trim() ?? "";
  const movementIdStr = body.movement_id?.trim();

  if (!sku && productId == null) {
    return c.json({ detail: "Either sku or product_id must be provided", code: "invalid_payload" }, 400);
  }

  if (!VALID_MOVEMENT_TYPES.includes(movementType)) {
    return c.json(
      { detail: `Invalid movement_type. Must be one of: ${VALID_MOVEMENT_TYPES.join(", ")}`, code: "invalid_payload" },
      400
    );
  }

  const isCycleCount = movementType === "cycle_count";
  if (isCycleCount) {
    if (countedQuantity == null) return c.json({ detail: "CYCLE_COUNT requires counted_quantity", code: "invalid_payload" }, 400);
    if (quantityDelta != null) return c.json({ detail: "CYCLE_COUNT cannot use quantity_delta", code: "invalid_payload" }, 400);
  } else {
    if (quantityDelta == null) return c.json({ detail: `${movementType} requires quantity_delta`, code: "invalid_payload" }, 400);
    if (countedQuantity != null) return c.json({ detail: `${movementType} cannot use counted_quantity`, code: "invalid_payload" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  const p = await resolveProduct(db, sku || undefined, productId);
  if (!p) return c.json({ detail: "Product not found", code: "product_not_found" }, 404);

  let movementId = movementIdStr ?? crypto.randomUUID();
  if (movementIdStr) {
    const [existing] = await db
      .select()
      .from(stockMovement)
      .where(eq(stockMovement.movementId, movementIdStr))
      .limit(1);
    if (existing) {
      const [level] = await db
        .select()
        .from(stockLevel)
        .where(and(eq(stockLevel.productId, existing.productId), eq(stockLevel.locationId, existing.locationId ?? "main")))
        .limit(1);
      return c.json(
        {
          movement: {
            movement_id: existing.movementId,
            product_id: existing.productId,
            movement_type: existing.movementType,
            quantity_delta: existing.quantityDelta,
            quantity_before: existing.quantityBefore,
            quantity_after: existing.quantityAfter,
            reference_type: existing.referenceType,
            reference_id: existing.referenceId,
            user_id: existing.userId,
            notes: existing.notes ?? "",
            created_at: existing.createdAt?.toISOString() ?? "",
            location_id: existing.locationId ?? "main",
          },
          stock_level: level
            ? {
                quantity: level.quantity ?? 0,
                available_quantity: (level.quantity ?? 0) - (level.reservedQuantity ?? 0),
                reserved_quantity: level.reservedQuantity ?? 0,
                last_movement_at: level.lastMovementAt?.toISOString() ?? null,
                location_id: level.locationId ?? "main",
              }
            : null,
          code: "idempotent_replay",
        },
        200
      );
    }
  }

  const [levelRow] = await db
    .select()
    .from(stockLevel)
    .where(and(eq(stockLevel.productId, p.id), eq(stockLevel.locationId, locationId)))
    .limit(1);

  let level = levelRow;
  if (!level) {
    const [inserted] = await db
      .insert(stockLevel)
      .values({ productId: p.id, locationId, quantity: 0, createdAt: new Date(), updatedAt: new Date() })
      .returning();
    level = inserted!;
  }

  const qtyBefore = level.quantity ?? 0;
  let delta = isCycleCount ? (countedQuantity ?? 0) - qtyBefore : (quantityDelta ?? 0);
  const qtyAfter = qtyBefore + delta;

  const [inserted] = await db
    .insert(stockMovement)
    .values({
      movementId,
      productId: p.id,
      stockLevelId: level.id,
      locationId,
      movementType,
      quantityDelta: delta,
      quantityBefore: qtyBefore,
      quantityAfter: qtyAfter,
      referenceType,
      referenceId,
      userId: user.id,
      notes,
      createdAt: new Date(),
    })
    .returning();

  await db
    .update(stockLevel)
    .set({ quantity: qtyAfter, lastMovementAt: new Date() })
    .where(eq(stockLevel.id, level.id));

  return c.json(
    {
      movement: {
        movement_id: inserted!.movementId,
        product_id: inserted!.productId,
        movement_type: inserted!.movementType,
        quantity_delta: inserted!.quantityDelta,
        quantity_before: inserted!.quantityBefore,
        quantity_after: inserted!.quantityAfter,
        reference_type: inserted!.referenceType,
        reference_id: inserted!.referenceId,
        user_id: inserted!.userId,
        notes: inserted!.notes ?? "",
        created_at: inserted!.createdAt?.toISOString() ?? "",
        location_id: inserted!.locationId ?? "main",
      },
      stock_level: {
        quantity: qtyAfter,
        available_quantity: qtyAfter - (level.reservedQuantity ?? 0),
        reserved_quantity: level.reservedQuantity ?? 0,
        last_movement_at: new Date().toISOString(),
        location_id: locationId,
      },
    },
    201
  );
}
