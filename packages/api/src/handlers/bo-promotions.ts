/**
 * Backoffice promotions CRUD.
 * GET/POST /bo/api/promotions, GET/PATCH/DELETE /bo/api/promotions/:id
 */
import type { Context } from "hono";
import { eq, and, gte, lte } from "drizzle-orm";
import { getDb } from "../db";
import { promotion } from "../schema/store";
import { requireBoPermission } from "../middleware/bo-auth";
import { CATEGORIES } from "../data/categories";
import type { Env } from "../env";

const VALID_TYPES = ["percentage_discount", "fixed_amount", "free_shipping"] as const;
const VALID_SCOPE_TYPES = ["all", "categories", "custom_group"] as const;
const VALID_CATEGORY_SLUGS = new Set(CATEGORIES.map((c) => c.slug));

function parseJsonArray<T>(raw: string | null): T[] {
  if (!raw || !raw.trim()) return [];
  try {
    const arr = JSON.parse(raw) as unknown;
    return Array.isArray(arr) ? (arr as T[]) : [];
  } catch {
    return [];
  }
}

function toPromotionJson(row: typeof promotion.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    code: row.code ?? null,
    type: row.type,
    percentage: row.percentage ?? 0,
    amount_cents: row.amountCents ?? 0,
    start_date: row.startDate,
    end_date: row.endDate,
    is_active: row.isActive ?? true,
    scope_type: row.scopeType,
    category_slugs: parseJsonArray<string>(row.categorySlugs),
    custom_group_name: row.customGroupName ?? null,
    product_ids: parseJsonArray<number>(row.productIds),
    created_at: row.createdAt?.toISOString() ?? null,
    updated_at: row.updatedAt?.toISOString() ?? null,
  };
}

export async function getBoPromotionsList(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_discounts");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const rows = await db.select().from(promotion).orderBy(promotion.createdAt);

  return c.json({
    results: rows.map(toPromotionJson),
    count: rows.length,
  });
}

export async function getBoPromotionDetail(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_discounts");
  if (err) return err;

  const id = parseInt(c.req.param("id"), 10);
  if (Number.isNaN(id)) return c.json({ detail: "Invalid promotion id", code: "invalid_id" }, 400);

  const db = getDb(c.env.DATABASE_URL);
  const [row] = await db.select().from(promotion).where(eq(promotion.id, id)).limit(1);

  if (!row) return c.json({ detail: "Promotion not found", code: "not_found" }, 404);

  return c.json(toPromotionJson(row));
}

export async function postBoPromotionCreate(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_discounts");
  if (err) return err;

  let body: {
    name?: string;
    code?: string;
    type?: string;
    percentage?: number;
    amount_cents?: number;
    start_date?: string;
    end_date?: string;
    is_active?: boolean;
    scope_type?: string;
    category_slugs?: string[];
    custom_group_name?: string;
    product_ids?: number[];
  };
  try {
    body = (await c.req.json()) as typeof body;
  } catch {
    return c.json({ detail: "Invalid JSON", code: "invalid_json" }, 400);
  }

  const name = (body.name ?? "").trim();
  if (!name) return c.json({ detail: "name is required", code: "validation_error" }, 400);

  const type = (body.type ?? "percentage_discount").trim();
  if (!VALID_TYPES.includes(type as (typeof VALID_TYPES)[number])) {
    return c.json({ detail: "type must be percentage_discount, fixed_amount, or free_shipping", code: "validation_error" }, 400);
  }

  const scopeType = (body.scope_type ?? "all").trim();
  if (!VALID_SCOPE_TYPES.includes(scopeType as (typeof VALID_SCOPE_TYPES)[number])) {
    return c.json({ detail: "scope_type must be all, categories, or custom_group", code: "validation_error" }, 400);
  }

  const startDate = (body.start_date ?? "").trim();
  const endDate = (body.end_date ?? "").trim();
  if (!startDate || !endDate) {
    return c.json({ detail: "start_date and end_date are required", code: "validation_error" }, 400);
  }

  const percentage = Math.max(0, Math.min(100, Number(body.percentage) || 0));
  const amountCents = Math.max(0, Math.floor(Number(body.amount_cents) || 0));

  let categorySlugs: string[] | null = null;
  if (scopeType === "categories") {
    const slugs = Array.isArray(body.category_slugs) ? body.category_slugs : [];
    const valid = slugs.filter((s) => VALID_CATEGORY_SLUGS.has(String(s).trim()));
    if (valid.length === 0) {
      return c.json({ detail: "At least one valid category_slug required when scope_type is categories", code: "validation_error" }, 400);
    }
    categorySlugs = valid;
  }

  let customGroupName: string | null = null;
  if (scopeType === "custom_group") {
    customGroupName = (body.custom_group_name ?? "").trim() || null;
  }

  const productIds = Array.isArray(body.product_ids) ? body.product_ids.filter((id) => Number.isInteger(id) && id > 0) : [];
  const codeRaw = (body.code ?? "").trim();
  const code = codeRaw ? codeRaw.toUpperCase() : null;

  const db = getDb(c.env.DATABASE_URL);
  const [inserted] = await db
    .insert(promotion)
    .values({
      name,
      code,
      type,
      percentage,
      amountCents,
      startDate,
      endDate,
      isActive: body.is_active !== false,
      scopeType,
      categorySlugs: categorySlugs ? JSON.stringify(categorySlugs) : null,
      customGroupName,
      productIds: productIds.length > 0 ? JSON.stringify(productIds) : null,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  if (!inserted) return c.json({ detail: "Failed to create promotion" }, 500);

  return c.json(toPromotionJson(inserted), 201);
}

export async function patchBoPromotion(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_discounts");
  if (err) return err;

  const id = parseInt(c.req.param("id"), 10);
  if (Number.isNaN(id)) return c.json({ detail: "Invalid promotion id", code: "invalid_id" }, 400);

  let body: {
    name?: string;
    code?: string;
    type?: string;
    percentage?: number;
    amount_cents?: number;
    start_date?: string;
    end_date?: string;
    is_active?: boolean;
    scope_type?: string;
    category_slugs?: string[];
    custom_group_name?: string;
    product_ids?: number[];
  };
  try {
    body = (await c.req.json()) as typeof body;
  } catch {
    return c.json({ detail: "Invalid JSON", code: "invalid_json" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  const [existing] = await db.select().from(promotion).where(eq(promotion.id, id)).limit(1);
  if (!existing) return c.json({ detail: "Promotion not found", code: "not_found" }, 404);

  const updates: Partial<typeof promotion.$inferInsert> = { updatedAt: new Date() };

  if (body.name !== undefined) {
    const n = String(body.name).trim();
    if (n) updates.name = n;
  }
  if (body.code !== undefined) {
    const raw = (body.code ?? "").trim();
    updates.code = raw ? raw.toUpperCase() : null;
  }
  if (body.type !== undefined && VALID_TYPES.includes(body.type as (typeof VALID_TYPES)[number])) {
    updates.type = body.type;
  }
  if (body.percentage !== undefined) updates.percentage = Math.max(0, Math.min(100, Number(body.percentage) || 0));
  if (body.amount_cents !== undefined) updates.amountCents = Math.max(0, Math.floor(Number(body.amount_cents) || 0));
  if (body.start_date !== undefined && body.start_date) updates.startDate = body.start_date;
  if (body.end_date !== undefined && body.end_date) updates.endDate = body.end_date;
  if (body.is_active !== undefined) updates.isActive = !!body.is_active;
  if (body.scope_type !== undefined && VALID_SCOPE_TYPES.includes(body.scope_type as (typeof VALID_SCOPE_TYPES)[number])) {
    updates.scopeType = body.scope_type;
  }
  if (body.category_slugs !== undefined) {
    const slugs = Array.isArray(body.category_slugs) ? body.category_slugs.filter((s) => VALID_CATEGORY_SLUGS.has(String(s).trim())) : [];
    updates.categorySlugs = slugs.length > 0 ? JSON.stringify(slugs) : null;
  }
  if (body.custom_group_name !== undefined) updates.customGroupName = (body.custom_group_name ?? "").trim() || null;
  if (body.product_ids !== undefined) {
    const ids = Array.isArray(body.product_ids) ? body.product_ids.filter((id) => Number.isInteger(id) && id > 0) : [];
    updates.productIds = ids.length > 0 ? JSON.stringify(ids) : null;
  }

  const [updated] = await db
    .update(promotion)
    .set(updates)
    .where(eq(promotion.id, id))
    .returning();

  if (!updated) return c.json({ detail: "Failed to update promotion" }, 500);

  return c.json(toPromotionJson(updated));
}

export async function deleteBoPromotion(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_discounts");
  if (err) return err;

  const id = parseInt(c.req.param("id"), 10);
  if (Number.isNaN(id)) return c.json({ detail: "Invalid promotion id", code: "invalid_id" }, 400);

  const db = getDb(c.env.DATABASE_URL);
  const [row] = await db.select().from(promotion).where(eq(promotion.id, id)).limit(1);
  if (!row) return c.json({ detail: "Promotion not found", code: "not_found" }, 404);

  await db.delete(promotion).where(eq(promotion.id, id));
  return c.body(null, 204);
}
