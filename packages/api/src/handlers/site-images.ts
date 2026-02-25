/**
 * GET /api/site-images/:slot/file — serve site image from R2 (no auth).
 */
import type { Context } from "hono";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { siteImage } from "../schema/bo";
import { SITE_IMAGE_SLOT_KEYS } from "../data/site-image-slots";
import type { Env } from "../env";

export async function getSiteImageFile(c: Context<{ Bindings: Env }>) {
  const slot = c.req.param("slot");
  if (!slot || !SITE_IMAGE_SLOT_KEYS.includes(slot as (typeof SITE_IMAGE_SLOT_KEYS)[number])) {
    return c.json({ error: "Not found" }, 404);
  }

  const db = getDb(c.env.DATABASE_URL);
  const [row] = await db.select().from(siteImage).where(eq(siteImage.slot, slot)).limit(1);
  if (!row?.r2Key) return c.json({ error: "Not found" }, 404);

  const env = c.env;
  if (!env.R2_BUCKET) return c.json({ error: "File storage not configured" }, 501);

  const obj = await env.R2_BUCKET.get(row.r2Key);
  if (!obj) return c.json({ error: "Not found" }, 404);

  return new Response(obj.body, {
    headers: {
      "Content-Type": row.contentType ?? obj.httpMetadata?.contentType ?? "image/png",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
