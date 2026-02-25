/**
 * Backoffice product tags CRUD.
 * GET/POST /bo/api/tags, GET/PATCH/DELETE /bo/api/tags/:id
 */
import type { Context } from "hono";
import { eq, sql } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { productTag, productTags } from "../schema/store";
import type { Env } from "../env";

const VALID_CATEGORIES = ["water_type", "species", "depth_current", "color"] as const;

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function getBoTagsList(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const url = new URL(c.req.url);
  const category = url.searchParams.get("category")?.trim() || null;

  const db = getDb(c.env.DATABASE_URL);

  const baseQuery = db
    .select({
      id: productTag.id,
      name: productTag.name,
      slug: productTag.slug,
      category: productTag.category,
      createdAt: productTag.createdAt,
      productCount: sql<number>`(SELECT count(*)::int FROM store_product_tags pt WHERE pt.producttag_id = ${productTag.id})`,
    })
    .from(productTag)
    .orderBy(productTag.category, productTag.name);

  const rows =
    category && VALID_CATEGORIES.includes(category as (typeof VALID_CATEGORIES)[number])
      ? await baseQuery.where(eq(productTag.category, category))
      : await baseQuery;

  const results = rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    category: r.category,
    created_at: r.createdAt?.toISOString() ?? null,
    product_count: r.productCount ?? 0,
  }));

  return c.json({ results, count: results.length });
}

export async function postBoTagCreate(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  let body: { name?: string; slug?: string; category?: string };
  try {
    body = (await c.req.json()) as typeof body;
  } catch {
    return c.json({ detail: "Invalid JSON", code: "invalid_json" }, 400);
  }

  const name = (body.name ?? "").trim();
  const category = (body.category ?? "").trim();
  const slug = (body.slug ?? "").trim() || slugify(name);

  if (!name) {
    return c.json({ detail: "name is required", code: "validation_error" }, 400);
  }
  if (!category || !VALID_CATEGORIES.includes(category as (typeof VALID_CATEGORIES)[number])) {
    return c.json(
      { detail: "category must be one of: water_type, species, depth_current, color", code: "validation_error" },
      400
    );
  }

  const finalSlug = slug || slugify(name);
  if (!finalSlug) {
    return c.json({ detail: "slug could not be derived from name", code: "validation_error" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  const [existingSlug] = await db.select().from(productTag).where(eq(productTag.slug, finalSlug)).limit(1);
  if (existingSlug) {
    return c.json({ detail: "A tag with this slug already exists", code: "duplicate_slug" }, 400);
  }
  const [existingName] = await db.select().from(productTag).where(eq(productTag.name, name)).limit(1);
  if (existingName) {
    return c.json({ detail: "A tag with this name already exists", code: "duplicate_name" }, 400);
  }

  const [inserted] = await db
    .insert(productTag)
    .values({ name, slug: finalSlug, category, createdAt: new Date() })
    .returning();

  if (!inserted) return c.json({ detail: "Failed to create tag" }, 500);

  return c.json(
    {
      id: inserted.id,
      name: inserted.name,
      slug: inserted.slug,
      category: inserted.category,
      created_at: inserted.createdAt?.toISOString() ?? null,
      product_count: 0,
    },
    201
  );
}

export async function getBoTagDetail(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const id = parseInt(c.req.param("id"), 10);
  if (Number.isNaN(id)) return c.json({ detail: "Invalid tag id", code: "invalid_id" }, 400);

  const db = getDb(c.env.DATABASE_URL);
  const [row] = await db
    .select({
      id: productTag.id,
      name: productTag.name,
      slug: productTag.slug,
      category: productTag.category,
      createdAt: productTag.createdAt,
      productCount: sql<number>`(SELECT count(*)::int FROM store_product_tags pt WHERE pt.producttag_id = ${productTag.id})`,
    })
    .from(productTag)
    .where(eq(productTag.id, id))
    .limit(1);

  if (!row) return c.json({ detail: "Product tag not found", code: "not_found" }, 404);

  return c.json({
    id: row.id,
    name: row.name,
    slug: row.slug,
    category: row.category,
    created_at: row.createdAt?.toISOString() ?? null,
    product_count: row.productCount ?? 0,
  });
}

export async function patchBoTag(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const id = parseInt(c.req.param("id"), 10);
  if (Number.isNaN(id)) return c.json({ detail: "Invalid tag id", code: "invalid_id" }, 400);

  let body: { name?: string; slug?: string; category?: string };
  try {
    body = (await c.req.json()) as typeof body;
  } catch {
    return c.json({ detail: "Invalid JSON", code: "invalid_json" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  const [tag] = await db.select().from(productTag).where(eq(productTag.id, id)).limit(1);
  if (!tag) return c.json({ detail: "Product tag not found", code: "not_found" }, 404);

  const updates: { name?: string; slug?: string; category?: string } = {};
  if (body.name !== undefined) {
    const n = String(body.name).trim();
    if (n) updates.name = n;
  }
  if (body.slug !== undefined) {
    const s = String(body.slug).trim() || slugify(tag.name);
    if (s && s !== tag.slug) {
      const [existing] = await db.select().from(productTag).where(eq(productTag.slug, s)).limit(1);
      if (existing) {
        return c.json({ detail: "A tag with this slug already exists", code: "duplicate_slug" }, 400);
      }
      updates.slug = s;
    }
  }
  if (body.category !== undefined && VALID_CATEGORIES.includes(body.category as (typeof VALID_CATEGORIES)[number])) {
    updates.category = body.category;
  }

  if (Object.keys(updates).length === 0) {
    return c.json({
      id: tag.id,
      name: tag.name,
      slug: tag.slug,
      category: tag.category,
      created_at: tag.createdAt?.toISOString() ?? null,
      product_count: 0,
    });
  }

  const [updated] = await db
    .update(productTag)
    .set(updates)
    .where(eq(productTag.id, id))
    .returning();

  if (!updated) return c.json({ detail: "Failed to update tag" }, 500);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(productTags)
    .where(eq(productTags.producttagId, id));

  return c.json({
    id: updated.id,
    name: updated.name,
    slug: updated.slug,
    category: updated.category,
    created_at: updated.createdAt?.toISOString() ?? null,
    product_count: countRow?.count ?? 0,
  });
}

export async function deleteBoTag(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const id = parseInt(c.req.param("id"), 10);
  if (Number.isNaN(id)) return c.json({ detail: "Invalid tag id", code: "invalid_id" }, 400);

  const db = getDb(c.env.DATABASE_URL);
  const [tag] = await db.select().from(productTag).where(eq(productTag.id, id)).limit(1);
  if (!tag) return c.json({ detail: "Product tag not found", code: "not_found" }, 404);

  await db.delete(productTags).where(eq(productTags.producttagId, id));
  await db.delete(productTag).where(eq(productTag.id, id));

  return c.body(null, 204);
}
