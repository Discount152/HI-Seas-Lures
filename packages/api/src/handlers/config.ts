/**
 * GET /api/config - Store configuration
 */
import type { Context } from "hono";
import { getDb } from "../db";
import { siteImage } from "../schema/bo";
import { getApiBase } from "../lib/api-base";
import { CATEGORIES } from "../data/categories";
import { SHAPES } from "../data/shapes";
import type { Env } from "../env";

const FREE_SHIPPING_THRESHOLD_CENTS = 5000; // €50

function formatCentsAsEuro(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

export async function getConfig(c: Context<{ Bindings: Env }>) {
  const site_images: Record<string, { url: string; object_position?: string }> = {};
  try {
    const db = getDb(c.env.DATABASE_URL);
    const rows = await db.select().from(siteImage);
    const apiBase = getApiBase(c);
    for (const row of rows) {
      const version = row.updatedAt ? new Date(row.updatedAt).getTime() : 0;
      site_images[row.slot] = {
        url: `${apiBase}/api/site-images/${encodeURIComponent(row.slot)}/file?v=${version}`,
        object_position: row.objectPosition ?? undefined,
      };
    }
  } catch {
    // Table may not exist yet; return empty
  }

  const resp = {
    shapes: SHAPES,
    categories: CATEGORIES,
    free_shipping_threshold_cents: FREE_SHIPPING_THRESHOLD_CENTS,
    free_shipping_threshold_formatted: formatCentsAsEuro(FREE_SHIPPING_THRESHOLD_CENTS),
    show_limited_drop: false,
    feature_flags: {
      pdp_variants: true,
      multi_carrier: true,
      b2b_prices: true,
      returns_portal: true,
      wishlist: true,
      multi_currency: false,
    },
    site_images,
  };
  c.header("Cache-Control", "no-store, max-age=0");
  return c.json(resp);
}
