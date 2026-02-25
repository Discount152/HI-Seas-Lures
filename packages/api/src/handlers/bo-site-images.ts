/**
 * Backoffice site image handlers — list, upload, delete.
 */
import type { Context } from "hono";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { siteImage } from "../schema/bo";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { getApiBase } from "../lib/api-base";
import { SITE_IMAGE_SLOTS, SITE_IMAGE_SLOT_KEYS, type SiteImageSlotKey } from "../data/site-image-slots";
import type { Env } from "../env";

type R2Bucket = { put: (k: string, v: ArrayBuffer, o?: { httpMetadata?: { contentType?: string } }) => Promise<void>; delete: (k: string) => Promise<void> };

export async function getBoSiteImagesList(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const rows = await db.select().from(siteImage);
  const bySlot = new Map(rows.map((r) => [r.slot, r]));
  const apiBase = getApiBase(c);

  const slots = SITE_IMAGE_SLOTS.map((def) => {
    const row = bySlot.get(def.key);
    return {
      key: def.key,
      label: def.label,
      description: def.description,
      url: row?.r2Key ? `${apiBase}/api/site-images/${encodeURIComponent(def.key)}/file` : null,
    };
  });

  return c.json({ slots });
}

export async function postBoSiteImageUpload(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const slot = c.req.param("slot");
  if (!slot || !SITE_IMAGE_SLOT_KEYS.includes(slot as SiteImageSlotKey)) {
    return c.json({ detail: "Invalid slot", code: "invalid_slot" }, 400);
  }

  const env = c.env as Env & { R2_BUCKET?: R2Bucket };
  if (!env.R2_BUCKET) {
    return c.json({ detail: "Site image upload requires R2. Configure R2_BUCKET in wrangler.toml.", code: "r2_required" }, 501);
  }

  const form = await c.req.parseBody();
  const file = form.file;
  if (!file || !(file instanceof File)) {
    return c.json({ detail: "No file provided", code: "missing_file" }, 400);
  }

  const arrayBuffer = await file.arrayBuffer();
  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const contentType = file.type || (ext === "jpg" || ext === "jpeg" ? "image/jpeg" : "image/png");
  const r2Key = `site/${slot}.${ext}`;

  await env.R2_BUCKET.put(r2Key, arrayBuffer, { httpMetadata: { contentType } });

  const db = getDb(c.env.DATABASE_URL);
  await db
    .insert(siteImage)
    .values({ slot, r2Key, contentType, updatedAt: new Date() })
    .onConflictDoUpdate({ target: siteImage.slot, set: { r2Key, contentType, updatedAt: new Date() } });

  const apiBase = getApiBase(c);
  const url = `${apiBase}/api/site-images/${encodeURIComponent(slot)}/file`;

  return c.json({ slot, url }, 201);
}

export async function deleteBoSiteImage(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const slot = c.req.param("slot");
  if (!slot || !SITE_IMAGE_SLOT_KEYS.includes(slot as SiteImageSlotKey)) {
    return c.json({ detail: "Invalid slot", code: "invalid_slot" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  const [row] = await db.select().from(siteImage).where(eq(siteImage.slot, slot)).limit(1);
  if (row?.r2Key) {
    const env = c.env as Env & { R2_BUCKET?: R2Bucket };
    if (env.R2_BUCKET) await env.R2_BUCKET.delete(row.r2Key);
    await db.delete(siteImage).where(eq(siteImage.slot, slot));
  }

  return c.json({ success: true });
}
