/**
 * Backoffice handlers for Stories page content blocks.
 */
import type { Context } from "hono";
import { eq, desc } from "drizzle-orm";
import { getDb } from "../db";
import { storiesBlock } from "../schema/bo";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { getApiBase } from "../lib/api-base";
import type { Env } from "../env";

type R2Bucket = { put: (k: string, v: ArrayBuffer, o?: { httpMetadata?: { contentType?: string } }) => Promise<void>; delete: (k: string) => Promise<void> };

export async function getBoStoriesBlocks(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const rows = await db
    .select()
    .from(storiesBlock)
    .orderBy(storiesBlock.sortOrder, storiesBlock.id);

  const apiBase = getApiBase(c);
  const blocks = rows.map((r) => ({
    id: r.id,
    type: r.type,
    content: r.content ?? "",
    image_url: r.r2Key ? `${apiBase}/api/stories-blocks/${r.id}/file` : null,
    sort_order: r.sortOrder ?? 0,
    created_at: r.createdAt,
    updated_at: r.updatedAt,
  }));

  return c.json({ blocks });
}

export async function postBoStoriesBlock(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const form = await c.req.parseBody();
  const type = String(form.type ?? "").trim() as "text" | "image" | "video";
  if (!["text", "image", "video"].includes(type)) {
    return c.json({ detail: "type must be text, image, or video", code: "invalid_type" }, 400);
  }

  const content = String(form.content ?? "").trim();
  const file = form.file;

  const db = getDb(c.env.DATABASE_URL);
  const [last] = await db.select({ sortOrder: storiesBlock.sortOrder }).from(storiesBlock).orderBy(desc(storiesBlock.sortOrder), desc(storiesBlock.id)).limit(1);
  const nextOrder = (last?.sortOrder ?? 0) + 1;

  if (type === "image") {
    if (!file || !(file instanceof File)) {
      return c.json({ detail: "Image block requires a file", code: "missing_file" }, 400);
    }
    const env = c.env as Env & { R2_BUCKET?: R2Bucket };
    if (!env.R2_BUCKET) {
      return c.json({ detail: "Stories image upload requires R2.", code: "r2_required" }, 501);
    }
    const arrayBuffer = await file.arrayBuffer();
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const contentType = file.type || (ext === "jpg" || ext === "jpeg" ? "image/jpeg" : "image/png");
    const r2Key = `stories/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
    await env.R2_BUCKET.put(r2Key, arrayBuffer, { httpMetadata: { contentType } });

    const [inserted] = await db
      .insert(storiesBlock)
      .values({
        type: "image",
        content: "",
        r2Key,
        contentType,
        sortOrder: nextOrder,
        updatedAt: new Date(),
      })
      .returning({ id: storiesBlock.id, sortOrder: storiesBlock.sortOrder });

    const apiBase = getApiBase(c);
    return c.json(
      {
        id: inserted!.id,
        type: "image",
        content: "",
        image_url: `${apiBase}/api/stories-blocks/${inserted!.id}/file`,
        sort_order: inserted!.sortOrder ?? 0,
      },
      201
    );
  }

  const [inserted] = await db
    .insert(storiesBlock)
    .values({
      type,
      content: content.slice(0, 50_000),
      sortOrder: nextOrder,
      updatedAt: new Date(),
    })
    .returning({ id: storiesBlock.id, sortOrder: storiesBlock.sortOrder });

  const apiBase = getApiBase(c);
  return c.json(
    {
      id: inserted!.id,
      type,
      content: content.slice(0, 50_000),
      image_url: null,
      sort_order: inserted!.sortOrder ?? 0,
    },
    201
  );
}

export async function patchBoStoriesBlock(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const id = c.req.param("id");
  const numId = parseInt(id ?? "", 10);
  if (Number.isNaN(numId)) return c.json({ detail: "Invalid id", code: "invalid_id" }, 400);

  let body: { content?: string; sort_order?: number };
  try {
    body = (await c.req.json()) as typeof body;
  } catch {
    return c.json({ detail: "Invalid JSON", code: "invalid_json" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  const [row] = await db.select().from(storiesBlock).where(eq(storiesBlock.id, numId)).limit(1);
  if (!row) return c.json({ detail: "Block not found", code: "not_found" }, 404);

  const updates: { content?: string; sortOrder?: number; updatedAt: Date } = { updatedAt: new Date() };
  if (body.content !== undefined) updates.content = String(body.content).slice(0, 50_000);
  if (body.sort_order !== undefined) updates.sortOrder = Number(body.sort_order) | 0;

  await db.update(storiesBlock).set(updates).where(eq(storiesBlock.id, numId));
  const [updated] = await db.select().from(storiesBlock).where(eq(storiesBlock.id, numId)).limit(1);
  const apiBase = getApiBase(c);
  return c.json({
    id: updated!.id,
    type: updated!.type,
    content: updated!.content ?? "",
    image_url: updated!.r2Key ? `${apiBase}/api/stories-blocks/${updated!.id}/file` : null,
    sort_order: updated!.sortOrder ?? 0,
  });
}

export async function deleteBoStoriesBlock(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const id = c.req.param("id");
  const numId = parseInt(id ?? "", 10);
  if (Number.isNaN(numId)) return c.json({ detail: "Invalid id", code: "invalid_id" }, 400);

  const db = getDb(c.env.DATABASE_URL);
  const [row] = await db.select().from(storiesBlock).where(eq(storiesBlock.id, numId)).limit(1);
  if (row?.r2Key) {
    const env = c.env as Env & { R2_BUCKET?: R2Bucket };
    if (env.R2_BUCKET) await env.R2_BUCKET.delete(row.r2Key);
  }
  await db.delete(storiesBlock).where(eq(storiesBlock.id, numId));
  return c.json({ success: true });
}
