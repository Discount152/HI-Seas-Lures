/**
 * Promotion eligibility and discount calculation.
 * Used by cart apply-coupon and checkout.
 */
import type { Context } from "hono";
import { eq, and, gte, lte } from "drizzle-orm";
import { getDb } from "../db";
import { promotion } from "../schema/store";
import { CATEGORY_BY_SLUG } from "../data/categories";
import type { Env } from "../env";

export type PromotionRow = {
  id: number;
  name: string;
  code: string | null;
  type: string;
  percentage: number | null;
  amountCents: number | null;
  startDate: string;
  endDate: string;
  isActive: boolean | null;
  scopeType: string;
  categorySlugs: string | null;
  customGroupName: string | null;
  productIds: string | null;
};

function parseJsonArray<T>(raw: string | null): T[] {
  if (!raw || !raw.trim()) return [];
  try {
    const arr = JSON.parse(raw) as unknown;
    return Array.isArray(arr) ? (arr as T[]) : [];
  } catch {
    return [];
  }
}

function isProductInCategory(productName: string, productSlug: string, categorySlug: string): boolean {
  const cat = CATEGORY_BY_SLUG[categorySlug];
  if (!cat) return false;
  const name = (productName ?? "").toLowerCase();
  const slug = (productSlug ?? "").toLowerCase();
  return cat.keywords.some((kw) => name.includes(kw.toLowerCase()) || slug.includes(kw.toLowerCase()));
}

export function isProductEligibleForPromotion(
  productId: number,
  productName: string,
  productSlug: string,
  promo: PromotionRow
): boolean {
  const scopeType = promo.scopeType;
  const productIds = parseJsonArray<number>(promo.productIds);
  const categorySlugs = parseJsonArray<string>(promo.categorySlugs);

  if (scopeType === "all") {
    if (productIds.length > 0) return productIds.includes(productId);
    return true;
  }

  if (scopeType === "categories") {
    const inCategory = categorySlugs.some((slug) => isProductInCategory(productName, productSlug, slug));
    if (!inCategory) return false;
    if (productIds.length > 0) return productIds.includes(productId);
    return true;
  }

  if (scopeType === "custom_group") {
    return productIds.includes(productId);
  }

  return false;
}

export function calculatePromotionDiscount(
  eligibleLines: Array<{ productId: number; productName: string; productSlug: string; lineTotalCents: number }>,
  promo: PromotionRow
): number {
  const type = promo.type;
  const percentage = promo.percentage ?? 0;
  const amountCents = promo.amountCents ?? 0;

  if (type === "percentage_discount") {
    const eligibleTotal = eligibleLines.reduce((s, l) => s + l.lineTotalCents, 0);
    return Math.round((eligibleTotal * percentage) / 100);
  }

  if (type === "fixed_amount") {
    const eligibleTotal = eligibleLines.reduce((s, l) => s + l.lineTotalCents, 0);
    return Math.min(amountCents, eligibleTotal);
  }

  if (type === "free_shipping") {
    return 0; // Handled separately in shipping calculation
  }

  return 0;
}

export async function findValidPromotionByCode(
  c: Context<{ Bindings: Env }>,
  code: string
): Promise<PromotionRow | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;

  const db = getDb(c.env.DATABASE_URL);
  const today = new Date().toISOString().slice(0, 10);

  const [row] = await db
    .select()
    .from(promotion)
    .where(
      and(
        eq(promotion.code, normalized),
        eq(promotion.isActive, true),
        lte(promotion.startDate, today),
        gte(promotion.endDate, today)
      )
    )
    .limit(1);

  return row ? (row as unknown as PromotionRow) : null;
}
