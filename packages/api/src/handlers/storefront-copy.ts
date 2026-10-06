/**
 * GET /api/storefront-copy - Merged storefront copy (defaults + DB overrides).
 */
import type { Context } from "hono";
import { like } from "drizzle-orm";
import { getDb } from "../db";
import { storefrontCopy } from "../schema/bo";
import { getAllDefaults } from "../data/storefront-copy-defaults";
import { applyNavCopyAliases } from "../lib/nav-copy-aliases";
import { applySupportCopyAliases } from "../lib/support-copy-aliases";
import type { Env } from "../env";

export async function getStorefrontCopy(c: Context<{ Bindings: Env }>) {
  const url = new URL(c.req.url);
  const area = url.searchParams.get("area")?.trim() || null;
  const locale = url.searchParams.get("locale")?.trim() || "en";

  const merged = { ...getAllDefaults(locale) };

  try {
    const db = getDb(c.env.DATABASE_URL);
    const overrides = area
      ? await db
          .select()
          .from(storefrontCopy)
          .where(like(storefrontCopy.key, `${area}.%`))
      : await db.select().from(storefrontCopy);

    for (const row of overrides) {
      merged[row.key] = row.value ?? "";
    }
    const overrideKeySet = new Set(overrides.map((row) => row.key));
    applyNavCopyAliases(merged, overrideKeySet);
    applySupportCopyAliases(merged, overrideKeySet);
  } catch {
    // DB may not have bo_storefront_copy; return defaults only
  }

  return c.json(merged);
}
