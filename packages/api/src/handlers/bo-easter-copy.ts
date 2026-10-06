/**
 * GET/PATCH /bo/api/easter-copy — easter copy overrides. Superuser only.
 */
import type { Context } from "hono";
import { like } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { easterCopy } from "../schema/bo";
import { getEasterDefaults } from "../data/storefront-copy-easter-defaults";
import type { Env } from "../env";

export async function getBoEasterCopy(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);
  if (!user.is_superuser) return c.json({ error: "Superuser only" }, 403);

  const url = new URL(c.req.url);
  const area = url.searchParams.get("area")?.trim() || null;

  const merged = { ...getEasterDefaults() };
  const db = getDb(c.env.DATABASE_URL);
  const overrides = area
    ? await db
        .select()
        .from(easterCopy)
        .where(like(easterCopy.key, `${area}.%`))
    : await db.select().from(easterCopy);

  for (const row of overrides) {
    merged[row.key] = row.value ?? "";
  }

  return c.json(merged);
}

export async function patchBoEasterCopy(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);
  if (!user.is_superuser) return c.json({ error: "Superuser only" }, 403);

  let body: { updates?: Record<string, string> };
  try {
    body = (await c.req.json()) as { updates?: Record<string, string> };
  } catch {
    return c.json({ detail: "Invalid JSON" }, 400);
  }

  const updates = body.updates && typeof body.updates === "object" ? body.updates : {};
  if (Object.keys(updates).length === 0) {
    return c.json({ detail: "Provide updates object" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  for (const [k, v] of Object.entries(updates)) {
    const key = String(k).trim().slice(0, 200);
    if (!key) continue;
    await db
      .insert(easterCopy)
      .values({ key, value: String(v ?? ""), updatedAt: new Date() })
      .onConflictDoUpdate({
        target: easterCopy.key,
        set: { value: String(v ?? ""), updatedAt: new Date() },
      });
  }

  const merged = { ...getEasterDefaults() };
  const overrides = await db.select().from(easterCopy);
  for (const row of overrides) {
    merged[row.key] = row.value ?? "";
  }
  return c.json(merged);
}
