/**
 * GET /api/profile - Get user profile (auth required).
 * PATCH /api/profile/update - Update profile (auth required).
 */
import type { Context } from "hono";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { storeProfile } from "../schema/auth";
import { storeCustomerGroup } from "../schema/auth";
import { getAuthenticatedUser } from "../lib/auth";
import type { Env } from "../env";

export async function getProfile(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const userId = user.id ?? parseInt(user.sub ?? "0", 10);
  const [profile] = await db
    .select()
    .from(storeProfile)
    .where(eq(storeProfile.user_id, userId))
    .limit(1);

  if (!profile) {
    return c.json({
      email: user.email,
      phone: "",
      shipping_name: "",
      shipping_street: "",
      shipping_city: "",
      shipping_state: "",
      shipping_postcode: "",
      shipping_country: "",
      is_member: false,
      customer_group: null,
      preferred_currency: "EUR",
    });
  }

  let customerGroup: { id: number; name: string; slug: string } | null = null;
  if (profile.customer_group_id) {
    const [cg] = await db
      .select()
      .from(storeCustomerGroup)
      .where(eq(storeCustomerGroup.id, profile.customer_group_id))
      .limit(1);
    if (cg) customerGroup = { id: cg.id, name: cg.name, slug: cg.slug };
  }

  return c.json({
    email: user.email,
    phone: profile.phone ?? "",
    shipping_name: profile.shipping_name ?? "",
    shipping_street: profile.shipping_street ?? "",
    shipping_city: profile.shipping_city ?? "",
    shipping_state: profile.shipping_state ?? "",
    shipping_postcode: profile.shipping_postcode ?? "",
    shipping_country: profile.shipping_country ?? "",
    is_member: profile.is_member ?? false,
    customer_group: customerGroup,
    preferred_currency: (profile.preferred_currency || "EUR").toUpperCase().slice(0, 3),
  });
}

export async function patchProfileUpdate(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: "Invalid request body" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  const userId = user.id ?? parseInt(user.sub ?? "0", 10);

  const [profile] = await db
    .select()
    .from(storeProfile)
    .where(eq(storeProfile.user_id, userId))
    .limit(1);

  const fieldMap: Record<string, (v: string) => string> = {
    phone: (v) => v,
    shipping_name: (v) => v,
    shipping_street: (v) => v,
    shipping_city: (v) => v,
    shipping_state: (v) => v,
    shipping_postcode: (v) => v,
    shipping_country: (v) => v.toUpperCase().slice(0, 2),
    preferred_currency: (v) => (v.toUpperCase().slice(0, 3) || "EUR"),
  };

  const updates: Record<string, string> = {};
  for (const [field, transform] of Object.entries(fieldMap)) {
    const val = body[field];
    if (val != null) {
      updates[field] = transform(String(val ?? "").trim());
    }
  }

  if (Object.keys(updates).length > 0) {
    if (profile) {
      await db
        .update(storeProfile)
        .set(updates as Record<string, unknown>)
        .where(eq(storeProfile.user_id, userId));
    } else {
      await db.insert(storeProfile).values({
        user_id: userId,
        ...updates,
      } as typeof storeProfile.$inferInsert);
    }
  }

  const [updated] = await db
    .select()
    .from(storeProfile)
    .where(eq(storeProfile.user_id, userId))
    .limit(1);

  return c.json({
    success: true,
    email: user.email,
    phone: updated?.phone ?? "",
    shipping_name: updated?.shipping_name ?? "",
    shipping_street: updated?.shipping_street ?? "",
    shipping_city: updated?.shipping_city ?? "",
    shipping_state: updated?.shipping_state ?? "",
    shipping_postcode: updated?.shipping_postcode ?? "",
    shipping_country: updated?.shipping_country ?? "",
    is_member: updated?.is_member ?? false,
  });
}
