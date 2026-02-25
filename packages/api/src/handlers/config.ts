/**
 * GET /api/config - Store configuration
 */
import type { Context } from "hono";
import { CATEGORIES } from "../data/categories";
import { SHAPES } from "../data/shapes";

const FREE_SHIPPING_THRESHOLD_CENTS = 5000; // €50

function formatCentsAsEuro(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

export async function getConfig(c: Context) {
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
  };
  return c.json(resp);
}
