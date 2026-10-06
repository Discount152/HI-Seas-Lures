/**
 * Public API for Stories page content blocks.
 * GET /api/stories-blocks — list blocks for storefront
 * GET /api/stories-blocks/:id/file — serve image block file from R2
 */
import type { Context } from "hono";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { storiesBlock } from "../schema/bo";
import { getApiBase } from "../lib/api-base";
import type { Env } from "../env";

export async function getStoriesBlocks(c: Context<{ Bindings: Env }>) {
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
  }));

  return c.json({ blocks });
}

export async function getStoriesBlockFile(c: Context<{ Bindings: Env }>) {
  const id = c.req.param("id");
  const numId = parseInt(id ?? "", 10);
  if (Number.isNaN(numId)) return c.json({ error: "Not found" }, 404);

  const db = getDb(c.env.DATABASE_URL);
  const [row] = await db.select().from(storiesBlock).where(eq(storiesBlock.id, numId)).limit(1);
  if (!row || row.type !== "image" || !row.r2Key) return c.json({ error: "Not found" }, 404);

  const env = c.env as Env & { R2_BUCKET?: { get: (k: string) => Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string } } | null> } };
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
