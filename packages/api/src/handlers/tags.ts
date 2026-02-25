/**
 * GET /api/tags - Product tags for shop sidebar
 * Groups by water_type, species, depth_current (excludes color)
 */
import type { Context } from "hono";
import { eq, inArray } from "drizzle-orm";
import { getDb } from "../db";
import { productTag } from "../schema/store";

const SIDEBAR_CATEGORIES = ["water_type", "species", "depth_current"] as const;

export async function getTags(c: Context) {
  const db = getDb(c.env.DATABASE_URL);

  const tags = await db
    .select()
    .from(productTag)
    .where(inArray(productTag.category, [...SIDEBAR_CATEGORIES]))
    .orderBy(productTag.category, productTag.name);

  const grouped: Record<string, { slug: string; name: string }[]> = {
    water_type: [],
    species: [],
    depth_current: [],
  };

  for (const t of tags) {
    if (grouped[t.category]) {
      grouped[t.category].push({ slug: t.slug, name: t.name });
    }
  }

  return c.json({ tags: grouped });
}
