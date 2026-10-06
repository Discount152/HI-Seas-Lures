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

/** Safe timestamp for cache-busting; never throws. */
function safeVersion(updatedAt: unknown): number {
  if (updatedAt == null) return 0;
  try {
    const t = new Date(updatedAt as string | number | Date).getTime();
    return Number.isFinite(t) ? t : 0;
  } catch {
    return 0;
  }
}

export async function getBoSiteImagesList(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const apiBase = getApiBase(c);

  type Row = { slot: string; r2Key: string; contentType: string | null; updatedAt: Date | null; objectPosition?: string | null };
  let rows: Row[];

  try {
    rows = await db.select().from(siteImage) as Row[];
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/object_position|column.*does not exist/i.test(msg)) {
      rows = await db
        .select({
          slot: siteImage.slot,
          r2Key: siteImage.r2Key,
          contentType: siteImage.contentType,
          updatedAt: siteImage.updatedAt,
        })
        .from(siteImage) as Row[];
      rows.forEach((r) => ((r as Row).objectPosition = null));
    } else {
      throw err;
    }
  }

  const bySlot = new Map(rows.map((r) => [r.slot, r]));

  const slots = SITE_IMAGE_SLOTS.map((def) => {
    const row = bySlot.get(def.key);
    const version = safeVersion(row?.updatedAt);
    return {
      key: def.key,
      label: def.label,
      description: def.description,
      url: row?.r2Key ? `${apiBase}/api/site-images/${encodeURIComponent(def.key)}/file?v=${version}` : null,
      object_position: row?.objectPosition ?? "center 50%",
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
  const version = Date.now();
  const url = `${apiBase}/api/site-images/${encodeURIComponent(slot)}/file?v=${version}`;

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

export async function patchBoSiteImage(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const slot = c.req.param("slot");
  if (!slot || !SITE_IMAGE_SLOT_KEYS.includes(slot as SiteImageSlotKey)) {
    return c.json({ detail: "Invalid slot", code: "invalid_slot" }, 400);
  }

  let body: { object_position?: string };
  try {
    body = (await c.req.json()) as typeof body;
  } catch {
    return c.json({ detail: "Invalid JSON", code: "invalid_json" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  const [row] = await db.select().from(siteImage).where(eq(siteImage.slot, slot)).limit(1);
  if (!row) return c.json({ detail: "No image for this slot", code: "not_found" }, 404);

  const updates: { objectPosition?: string; updatedAt: Date } = { updatedAt: new Date() };
  if (body.object_position !== undefined) {
    updates.objectPosition = String(body.object_position).slice(0, 80) || "center 50%";
  }

  await db.update(siteImage).set(updates).where(eq(siteImage.slot, slot));

  const [updated] = await db.select().from(siteImage).where(eq(siteImage.slot, slot)).limit(1);
  return c.json({
    slot: updated!.slot,
    object_position: updated!.objectPosition ?? "center 50%",
  });
}
