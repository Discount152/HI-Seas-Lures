/**
 * GET /api/easter-splash — public splash config (message, image URL, duration).
 * Image comes from site image slot "easter_splash" when set.
 */
import type { Context } from "hono";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { easterSplash, siteImage } from "../schema/bo";
import { getApiBase } from "../lib/api-base";
import type { Env } from "../env";

export async function getEasterSplash(c: Context<{ Bindings: Env }>) {
  const db = getDb(c.env.DATABASE_URL);
  const [splash] = await db
    .select()
    .from(easterSplash)
    .where(eq(easterSplash.id, 1))
    .limit(1);

  const message = splash?.message ?? "";
  const durationSeconds = splash?.durationSeconds ?? 6;

  let imageUrl: string | null = null;
  try {
    const [img] = await db
      .select({ r2Key: siteImage.r2Key })
      .from(siteImage)
      .where(eq(siteImage.slot, "easter_splash"))
      .limit(1);
    if (img?.r2Key) {
      const apiBase = getApiBase(c);
      imageUrl = `${apiBase}/api/site-images/easter_splash/file`;
    }
  } catch {
    // slot may not exist yet
  }

  return c.json({ message, imageUrl, durationSeconds });
}
