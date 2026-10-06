/**
 * GET /api/products/:slug/reviews - List approved reviews (paginated).
 * POST /api/reviews/create - Create review (auth required).
 */
import type { Context } from "hono";
import { eq, and, desc, sql } from "drizzle-orm";
import { getDb } from "../db";
import { product } from "../schema/store";
import { review as reviewSchema } from "../schema/review";
import { authUser } from "../schema/auth";
import { getAuthenticatedUser } from "../lib/auth";
import type { Env } from "../env";

const PER_PAGE = 10;

export async function getProductReviews(c: Context<{ Bindings: Env }>) {
  const slug = c.req.param("slug");
  const url = new URL(c.req.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);

  const db = getDb(c.env.DATABASE_URL);

  const [p] = await db
    .select()
    .from(product)
    .where(and(eq(product.slug, slug), eq(product.isArchived, false), eq(product.markedForDeletion, false), eq(product.isPublished, true)));

  if (!p) {
    return c.json({ error: "Product not found" }, 404);
  }

  const offset = (page - 1) * PER_PAGE;
  const reviews = await db
    .select({
      id: reviewSchema.id,
      rating: reviewSchema.rating,
      title: reviewSchema.title,
      body: reviewSchema.body,
      createdAt: reviewSchema.createdAt,
      userEmail: authUser.email,
      userFirstName: authUser.first_name,
      userLastName: authUser.last_name,
    })
    .from(reviewSchema)
    .innerJoin(authUser, eq(reviewSchema.userId, authUser.id))
    .where(and(eq(reviewSchema.productId, p.id), eq(reviewSchema.status, "approved")))
    .orderBy(desc(reviewSchema.createdAt))
    .limit(PER_PAGE + 1)
    .offset(offset);

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(reviewSchema)
    .where(and(eq(reviewSchema.productId, p.id), eq(reviewSchema.status, "approved")));
  const totalCount = countResult[0]?.count ?? 0;

  const items = reviews.slice(0, PER_PAGE).map((r) => {
    const display =
      [r.userFirstName, r.userLastName].filter(Boolean).join(" ") ||
      r.userEmail?.split("@")[0] ||
      "Anonymous";
    return {
      id: r.id,
      user_display: display,
      rating: r.rating,
      title: r.title ?? "",
      body: r.body ?? "",
      created_at: r.createdAt?.toISOString() ?? "",
    };
  });

  return c.json({
    reviews: items,
    page,
    num_pages: Math.ceil(totalCount / PER_PAGE),
    count: totalCount,
    has_next: page * PER_PAGE < totalCount,
    has_previous: page > 1,
  });
}

export async function postReviewCreate(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedUser(c);
  if (!user) {
    return c.json({ error: "Authentication required" }, 401);
  }

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: "Invalid JSON" }, 400);
  }

  const productSlug = String(body.product_slug ?? "").trim();
  const productId = body.product_id != null ? parseInt(String(body.product_id), 10) : undefined;
  const ratingRaw = body.rating;
  const title = String(body.title ?? "").trim().slice(0, 200);
  const bodyText = String(body.body ?? "").trim().slice(0, 2000);

  const db = getDb(c.env.DATABASE_URL);

  let p: { id: number } | undefined;
  if (productId != null && !isNaN(productId)) {
    const [found] = await db.select({ id: product.id }).from(product).where(eq(product.id, productId)).limit(1);
    p = found;
  } else if (productSlug) {
    const [found] = await db.select({ id: product.id }).from(product).where(eq(product.slug, productSlug)).limit(1);
    p = found;
  }

  if (!p) {
    return c.json({ error: "Product not found" }, 404);
  }

  const [fullProduct] = await db
    .select()
    .from(product)
    .where(eq(product.id, p.id))
    .limit(1);
  if (fullProduct?.isArchived || fullProduct?.markedForDeletion || !fullProduct?.isPublished) {
    return c.json({ error: "Product not available" }, 400);
  }

  let rating: number;
  try {
    rating = parseInt(String(ratingRaw), 10);
    if (rating < 1 || rating > 5) throw new Error("Invalid");
  } catch {
    return c.json({ error: "rating must be 1-5" }, 400);
  }

  const userId = user.id ?? parseInt(user.sub ?? "0", 10);
  if (!userId) {
    return c.json({ error: "Authentication required" }, 401);
  }

  const [existing] = await db
    .select()
    .from(reviewSchema)
    .where(and(eq(reviewSchema.productId, p.id), eq(reviewSchema.userId, userId)))
    .limit(1);

  if (existing) {
    await db
      .update(reviewSchema)
      .set({
        rating,
        title,
        body: bodyText,
        status: "pending",
        updatedAt: new Date(),
      })
      .where(eq(reviewSchema.id, existing.id));
  } else {
    await db.insert(reviewSchema).values({
      productId: p.id,
      userId,
      rating,
      title,
      body: bodyText,
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  const [updated] = await db
    .select()
    .from(reviewSchema)
    .where(and(eq(reviewSchema.productId, p.id), eq(reviewSchema.userId, userId)))
    .limit(1);

  return c.json({
    id: updated?.id ?? existing?.id,
    rating,
    title,
    body: bodyText,
    status: "pending",
    created_at: updated?.createdAt?.toISOString() ?? existing?.createdAt?.toISOString() ?? new Date().toISOString(),
    message: "Review submitted for moderation.",
  });
}
