/**
 * GET /api/search - Search products by name/description.
 * GET /api/search/suggest - Typeahead suggestions.
 */
import type { Context } from "hono";
import { eq, and, or, sql } from "drizzle-orm";
import { getDb } from "../db";
import { product } from "../schema/store";
import { toProductDict } from "../lib/product-serializer";
import type { Env } from "../env";

const PER_PAGE = 20;

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function getSearch(c: Context<{ Bindings: Env }>) {
  const url = new URL(c.req.url);
  const q = (url.searchParams.get("q") || "").trim();
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);

  if (!q) {
    return c.json({ results: [], query: "" });
  }

  const db = getDb(c.env.DATABASE_URL);
  const baseWhere = and(eq(product.isArchived, false), eq(product.markedForDeletion, false), eq(product.isPublished, true));

  // Exact match
  const slugified = slugify(q);
  const [exact] = await db
    .select()
    .from(product)
    .where(
      and(
        baseWhere,
        or(
          sql`LOWER(${product.name}) = LOWER(${q})`,
          sql`LOWER(${product.slug}) = LOWER(${slugified})`
        )!
      )
    )
    .limit(1);

  if (exact) {
    const result = await toProductDict(c, exact);
    return c.json({
      results: [result],
      query: q,
      exact_match: true,
      redirect_slug: exact.slug,
    });
  }

  // Token AND match
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
  let products = await db
    .select()
    .from(product)
    .where(baseWhere)
    .orderBy(product.name);

  for (const t of tokens) {
    products = products.filter(
      (p) =>
        (p.name?.toLowerCase().includes(t) ?? false) ||
        (p.description?.toLowerCase().includes(t) ?? false)
    );
  }

  const totalCount = products.length;
  const offset = (page - 1) * PER_PAGE;
  const pageProducts = products.slice(offset, offset + PER_PAGE);
  const results = await Promise.all(pageProducts.map((p) => toProductDict(c, p)));

  if (tokens.length > 1 && results.length === 1) {
    return c.json({
      results,
      query: q,
      exact_match: true,
      redirect_slug: results[0]?.slug,
    });
  }

  return c.json({
    results,
    page,
    num_pages: Math.ceil(totalCount / PER_PAGE),
    count: totalCount,
    has_next: page * PER_PAGE < totalCount,
    has_previous: page > 1,
    query: q,
    exact_match: false,
  });
}

export async function getSearchSuggest(c: Context<{ Bindings: Env }>) {
  const url = new URL(c.req.url);
  const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
  const limit = Math.min(parseInt(url.searchParams.get("limit") || "5", 10) || 5, 10);

  if (!q) {
    return c.json({ suggestions: [] });
  }

  const db = getDb(c.env.DATABASE_URL);
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);

  let products = await db
    .select({ slug: product.slug, name: product.name })
    .from(product)
    .where(and(eq(product.isArchived, false), eq(product.markedForDeletion, false), eq(product.isPublished, true)))
    .orderBy(product.name);

  for (const t of tokens) {
    products = products.filter(
      (p) =>
        (p.name?.toLowerCase().includes(t) ?? false)
    );
  }

  const suggestions = products.slice(0, limit).map((p) => ({
    type: "product",
    slug: p.slug,
    name: p.name,
  }));

  return c.json({ suggestions });
}
