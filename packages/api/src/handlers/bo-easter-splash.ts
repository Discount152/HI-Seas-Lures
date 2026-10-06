/**
 * GET/PATCH /bo/api/easter-splash — splash message and duration. Superuser only.
 * Image is managed via Site Images (slot easter_splash).
 */
import type { Context } from "hono";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { easterSplash, siteImage } from "../schema/bo";
import { getApiBase } from "../lib/api-base";
import type { Env } from "../env";

export async function getBoEasterSplash(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);
  if (!user.is_superuser) return c.json({ error: "Superuser only" }, 403);

  const db = getDb(c.env.DATABASE_URL);
  const [splash] = await db
    .select()
    .from(easterSplash)
    .where(eq(easterSplash.id, 1))
    .limit(1);

  let imageUrl: string | null = null;
  try {
    const [img] = await db
      .select({ r2Key: siteImage.r2Key })
      .from(siteImage)
      .where(eq(siteImage.slot, "easter_splash"))
      .limit(1);
    if (img?.r2Key) {
      imageUrl = `${getApiBase(c)}/api/site-images/easter_splash/file`;
    }
  } catch {
    // ignore
  }

  return c.json({
    message: splash?.message ?? "",
    imageUrl,
    duration_seconds: splash?.durationSeconds ?? 6,
  });
}

export async function patchBoEasterSplash(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);
  if (!user.is_superuser) return c.json({ error: "Superuser only" }, 403);

  let body: { message?: string; duration_seconds?: number };
  try {
    body = (await c.req.json()) as { message?: string; duration_seconds?: number };
  } catch {
    return c.json({ detail: "Invalid JSON" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  const [existing] = await db
    .select()
    .from(easterSplash)
    .where(eq(easterSplash.id, 1))
    .limit(1);

  const message = body.message !== undefined ? String(body.message) : (existing?.message ?? "");
  const durationSeconds = body.duration_seconds !== undefined
    ? Math.max(1, Math.min(60, Number(body.duration_seconds) || 6))
    : (existing?.durationSeconds ?? 6);

  if (existing) {
    await db
      .update(easterSplash)
      .set({ message, durationSeconds, updatedAt: new Date() })
      .where(eq(easterSplash.id, 1));
  } else {
    await db.insert(easterSplash).values({
      id: 1,
      message,
      durationSeconds,
      updatedAt: new Date(),
    });
  }

  const [updated] = await db
    .select()
    .from(easterSplash)
    .where(eq(easterSplash.id, 1))
    .limit(1);

  let imageUrl: string | null = null;
  try {
    const [img] = await db
      .select({ r2Key: siteImage.r2Key })
      .from(siteImage)
      .where(eq(siteImage.slot, "easter_splash"))
      .limit(1);
    if (img?.r2Key) imageUrl = `${getApiBase(c)}/api/site-images/easter_splash/file`;
  } catch {
    // ignore
  }

  return c.json({
    message: updated?.message ?? "",
    imageUrl,
    duration_seconds: updated?.durationSeconds ?? 6,
  });
}
