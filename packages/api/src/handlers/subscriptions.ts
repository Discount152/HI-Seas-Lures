/**
 * GET /api/subscriptions - List user subscriptions (auth required).
 * POST /api/subscriptions/create - Create subscription (auth required).
 */
import type { Context } from "hono";
import { eq, and, desc } from "drizzle-orm";
import { getDb } from "../db";
import { product, subscription } from "../schema/store";
import { getAuthenticatedUser } from "../lib/auth";
import type { Env } from "../env";

export async function getSubscriptionsList(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const userId = user.id ?? parseInt(user.sub ?? "0", 10);
  const db = getDb(c.env.DATABASE_URL);

  const subs = await db
    .select()
    .from(subscription)
    .where(eq(subscription.userId, userId))
    .orderBy(desc(subscription.createdAt));

  const results = [];
  for (const s of subs) {
    const [p] = await db
      .select({ name: product.name, slug: product.slug })
      .from(product)
      .where(eq(product.id, s.productId))
      .limit(1);
    results.push({
      id: s.id,
      product_id: s.productId,
      product_name: p?.name ?? "",
      product_slug: p?.slug ?? "",
      status: s.status,
      quantity: s.quantity ?? 1,
      current_period_end: s.currentPeriodEnd?.toISOString() ?? null,
      created_at: s.createdAt?.toISOString() ?? "",
    });
  }

  return c.json({ subscriptions: results });
}

export async function postSubscriptionCreate(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: "Invalid JSON" }, 400);
  }

  const productId = body.product_id != null ? parseInt(String(body.product_id), 10) : undefined;
  if (!productId) return c.json({ error: "product_id required" }, 400);

  const quantity = Math.max(1, parseInt(String(body.quantity ?? 1), 10) || 1);
  const userId = user.id ?? parseInt(user.sub ?? "0", 10);
  const db = getDb(c.env.DATABASE_URL);

  const [p] = await db
    .select()
    .from(product)
    .where(
      and(
        eq(product.id, productId),
        eq(product.isArchived, false),
        eq(product.markedForDeletion, false),
        eq(product.isPublished, true),
        eq(product.isSubscription, true)
      )
    )
    .limit(1);

  if (!p) return c.json({ error: "Subscription product not found" }, 404);

  const [existing] = await db
    .select()
    .from(subscription)
    .where(
      and(
        eq(subscription.userId, userId),
        eq(subscription.productId, productId)
      )
    )
    .limit(1);

  if (existing) {
    await db
      .update(subscription)
      .set({ quantity, updatedAt: new Date() })
      .where(eq(subscription.id, existing.id));
  } else {
    await db.insert(subscription).values({
      userId,
      productId,
      status: "active",
      quantity,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  const [sub] = await db
    .select()
    .from(subscription)
    .where(
      and(
        eq(subscription.userId, userId),
        eq(subscription.productId, productId)
      )
    )
    .limit(1);

  return c.json(
    {
      id: sub!.id,
      product_id: sub!.productId,
      status: sub!.status,
      quantity: sub!.quantity ?? 1,
      message: "Subscription created. Payment will be set up via Stripe Billing when configured.",
    },
    201
  );
}
