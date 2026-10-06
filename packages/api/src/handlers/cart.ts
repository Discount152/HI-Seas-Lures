/**
 * Cart handlers - cookie-based cart
 * GET /cart/data, POST /cart/add/:id, /cart/update/:id, /cart/remove/:id
 */
import type { Context } from "hono";
import { eq, and, inArray } from "drizzle-orm";
import { getDb } from "../db";
import { product, productImage, productVariant, stockLevel, order } from "../schema/store";
import {
  getCartFromCookie,
  setCartCookie,
  getCouponFromCookie,
  setCouponCookie,
  clearCouponCookie,
  addToCartDict,
  setCartDictQty,
  removeFromCartDict,
  parseCartKey,
  type CartDict,
} from "../lib/cart-cookie";
import {
  findValidPromotionByCode,
  isProductEligibleForPromotion,
  calculatePromotionDiscount,
} from "../lib/promotion-eligibility";
import { getApiBase, resolveProductImageUrl } from "../lib/api-base";
import type { Env } from "../env";

const FREE_SHIPPING_THRESHOLD_CENTS = 5000;

function formatCents(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

function freeShippingRemaining(subtotalCents: number): number | null {
  if (FREE_SHIPPING_THRESHOLD_CENTS <= 0) return null;
  const remaining = FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents;
  return remaining > 0 ? remaining : null;
}

function setCartResponse(c: Context, cart: CartDict) {
  c.header("Set-Cookie", setCartCookie(cart));
}

async function buildCartData(
  c: Context,
  cart: CartDict
): Promise<{
  items: Array<{
    id: number;
    name: string;
    slug: string;
    price_cents: number;
    price_formatted: string;
    quantity: number;
    line_total_cents: number;
    line_total_formatted: string;
    image_url: string;
    weight_grams: number;
    variant_id?: number;
    variant_display_name?: string;
    variant_image_url?: string;
  }>;
  item_count: number;
  subtotal_cents: number;
  subtotal_formatted: string;
  total_weight_grams: number;
  free_shipping_remaining_cents: number | null;
  free_shipping_remaining_formatted: string | null;
  free_shipping_threshold_cents: number;
  discount_cents?: number;
  applied_coupon_code?: string | null;
}> {
  const emptyResult = {
    items: [],
    item_count: 0,
    subtotal_cents: 0,
    subtotal_formatted: formatCents(0),
    total_weight_grams: 0,
    free_shipping_remaining_cents: FREE_SHIPPING_THRESHOLD_CENTS,
    free_shipping_remaining_formatted: formatCents(FREE_SHIPPING_THRESHOLD_CENTS),
    free_shipping_threshold_cents: FREE_SHIPPING_THRESHOLD_CENTS,
    discount_cents: 0,
    applied_coupon_code: null as string | null,
  };
  if (Object.keys(cart).length === 0) {
    return emptyResult;
  }

  const productIds = new Set<number>();
  const variantIds: number[] = [];
  for (const key of Object.keys(cart)) {
    const { productId, variantId } = parseCartKey(key);
    if (!isNaN(productId)) productIds.add(productId);
    if (variantId != null && !isNaN(variantId)) variantIds.push(variantId);
  }

  const db = getDb(c.env.DATABASE_URL);
  const products = await db
    .select()
    .from(product)
    .where(
      and(
        inArray(product.id, [...productIds]),
        eq(product.isArchived, false),
        eq(product.markedForDeletion, false),
        eq(product.isPublished, true)
      )
    );

  const productMap = new Map(products.map((p) => [p.id, p]));

  const variants =
    variantIds.length > 0
      ? await db
          .select()
          .from(productVariant)
          .where(inArray(productVariant.id, variantIds))
      : [];
  const variantMap = new Map(variants.map((v) => [v.id, v]));

  const images = await db
    .select()
    .from(productImage)
    .where(inArray(productImage.productId, [...productIds]))
    .orderBy(productImage.sortOrder);

  const primaryByProduct = new Map<number, string>();
  const primaryImageIdByProduct = new Map<number, number>();
  for (const img of images) {
    if (!primaryByProduct.has(img.productId)) {
      primaryByProduct.set(img.productId, img.image);
      primaryImageIdByProduct.set(img.productId, img.id);
    }
  }

  const apiBase = getApiBase(c as Context<{ Bindings: Env }>);

  const items: Array<{
    id: number;
    name: string;
    slug: string;
    price_cents: number;
    price_formatted: string;
    quantity: number;
    line_total_cents: number;
    line_total_formatted: string;
    image_url: string;
    weight_grams: number;
    variant_id?: number;
    variant_display_name?: string;
    variant_image_url?: string;
  }> = [];
  let subtotalCents = 0;
  let totalWeight = 0;

  for (const [key, qty] of Object.entries(cart)) {
    const { productId, variantId } = parseCartKey(key);
    const p = productMap.get(productId);
    if (!p || qty <= 0) continue;

    let unitCents = p.priceCents;
    let rawImageUrl = p.image || primaryByProduct.get(p.id) || "";
    let variantDisplayName: string | undefined;
    let variantImageUrl: string | undefined;

    if (variantId != null) {
      const v = variantMap.get(variantId);
      if (v && v.productId === productId) {
        unitCents = p.priceCents; // TODO: variant price if different
        variantDisplayName = v.colorName;
        variantImageUrl = v.image || "";
        if (variantImageUrl) rawImageUrl = variantImageUrl;
      }
    }

    const imageIdForResolve =
      variantImageUrl != null && variantImageUrl !== "" ? undefined : primaryImageIdByProduct.get(p.id);
    const imageUrl = resolveProductImageUrl(apiBase, p.id, imageIdForResolve, rawImageUrl);

    const lineTotal = unitCents * qty;
    subtotalCents += lineTotal;
    totalWeight += (p.weightGrams ?? 500) * qty;

    items.push({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price_cents: unitCents,
      price_formatted: formatCents(unitCents),
      quantity: qty,
      line_total_cents: lineTotal,
      line_total_formatted: formatCents(lineTotal),
      image_url: imageUrl,
      weight_grams: p.weightGrams ?? 500,
      ...(variantId != null && { variant_id: variantId }),
      ...(variantDisplayName != null && { variant_display_name: variantDisplayName }),
      ...(variantImageUrl != null && { variant_image_url: variantImageUrl }),
    });
  }

  const remaining = freeShippingRemaining(subtotalCents);

  let discountCents = 0;
  let appliedCouponCode: string | null = null;
  const couponCode = getCouponFromCookie(c.req.header("Cookie"));
  if (couponCode) {
    const promo = await findValidPromotionByCode(c as Context<{ Bindings: Env }>, couponCode);
    if (promo) {
      const eligibleLines = items
        .filter((i) => isProductEligibleForPromotion(i.id, i.name, i.slug, promo))
        .map((i) => ({ productId: i.id, productName: i.name, productSlug: i.slug, lineTotalCents: i.line_total_cents }));
      discountCents = calculatePromotionDiscount(eligibleLines, promo);
      appliedCouponCode = promo.code ?? couponCode;
    }
  }

  return {
    items,
    item_count: items.reduce((s, i) => s + i.quantity, 0),
    subtotal_cents: subtotalCents,
    subtotal_formatted: formatCents(subtotalCents),
    total_weight_grams: totalWeight,
    free_shipping_remaining_cents: remaining,
    free_shipping_remaining_formatted: remaining != null ? formatCents(remaining) : null,
    free_shipping_threshold_cents: FREE_SHIPPING_THRESHOLD_CENTS,
    discount_cents: discountCents,
    applied_coupon_code: appliedCouponCode,
  };
}

export async function getCartData(c: Context<{ Bindings: Env }>) {
  const cookie = c.req.header("Cookie");
  const cart = getCartFromCookie(cookie);
  const data = await buildCartData(c, cart);
  return c.json(data);
}

export async function postCartAdd(c: Context<{ Bindings: Env }>) {
  const productId = parseInt(c.req.param("product_id"), 10);
  if (isNaN(productId)) return c.json({ error: "Invalid product" }, 400);

  let form: Record<string, unknown>;
  const contentType = c.req.header("Content-Type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      form = (await c.req.json()) as Record<string, unknown>;
    } catch {
      form = {};
    }
  } else {
    form = (await c.req.parseBody()) as Record<string, unknown>;
  }
  const qty = Math.min(99, Math.max(1, parseInt(String(form.qty ?? form.quantity ?? 1), 10) || 1));
  const variantIdRaw = form.variant_id ?? form.variantId;
  const variantId =
    variantIdRaw != null && variantIdRaw !== ""
      ? parseInt(String(variantIdRaw), 10)
      : undefined;

  const db = getDb(c.env.DATABASE_URL);
  const [p] = await db
    .select()
    .from(product)
    .where(
      and(eq(product.id, productId), eq(product.isArchived, false), eq(product.markedForDeletion, false), eq(product.isPublished, true))
    );

  if (!p) return c.json({ error: "This product is no longer available." }, 400);

  const [level] = await db
    .select()
    .from(stockLevel)
    .where(and(eq(stockLevel.productId, productId), eq(stockLevel.locationId, "main")));
  const available = level ? (level.quantity ?? 0) - (level.reservedQuantity ?? 0) : 0;
  const allowOutOfStock = (c.env as { ALLOW_ADD_OUT_OF_STOCK?: string }).ALLOW_ADD_OUT_OF_STOCK === "true";
  if (available <= 0 && !allowOutOfStock) return c.json({ error: "This product is out of stock." }, 400);

  const addQty = allowOutOfStock && available <= 0 ? qty : Math.min(qty, available);
  const cookie = c.req.header("Cookie");
  const cart = getCartFromCookie(cookie);
  const nextCart = addToCartDict(cart, productId, addQty, variantId);

  setCartResponse(c, nextCart);
  const data = await buildCartData(c, nextCart);
  return c.json(data);
}

export async function postCartUpdate(c: Context<{ Bindings: Env }>) {
  const productId = parseInt(c.req.param("product_id"), 10);
  if (isNaN(productId)) return c.json({ error: "Invalid product" }, 400);

  const form = await c.req.parseBody();
  const qtyRaw = parseInt(String(form.qty ?? form.quantity ?? 0), 10);
  const variantIdRaw = form.variant_id ?? form.variantId;
  const variantId =
    variantIdRaw != null && variantIdRaw !== ""
      ? parseInt(String(variantIdRaw), 10)
      : undefined;

  const db = getDb(c.env.DATABASE_URL);
  const [p] = await db
    .select()
    .from(product)
    .where(
      and(eq(product.id, productId), eq(product.isArchived, false), eq(product.markedForDeletion, false), eq(product.isPublished, true))
    );

  if (!p) return c.json({ error: "This product is no longer available." }, 400);

  const [level] = await db
    .select()
    .from(stockLevel)
    .where(and(eq(stockLevel.productId, productId), eq(stockLevel.locationId, "main")));
  const available = level ? (level.quantity ?? 0) - (level.reservedQuantity ?? 0) : 0;
  const allowOutOfStock = (c.env as { ALLOW_ADD_OUT_OF_STOCK?: string }).ALLOW_ADD_OUT_OF_STOCK === "true";
  const clampedQty = allowOutOfStock && available <= 0 ? Math.max(0, qtyRaw) : Math.min(Math.max(0, qtyRaw), available);

  const cookie = c.req.header("Cookie");
  const cart = getCartFromCookie(cookie);
  const nextCart = setCartDictQty(cart, productId, clampedQty, variantId);

  setCartResponse(c, nextCart);
  const data = await buildCartData(c, nextCart);
  return c.json(data);
}

export async function postCartRemove(c: Context<{ Bindings: Env }>) {
  const productId = parseInt(c.req.param("product_id"), 10);
  if (isNaN(productId)) return c.json({ error: "Invalid product" }, 400);

  const form = await c.req.parseBody();
  const variantIdRaw = form.variant_id ?? form.variantId;
  const variantId =
    variantIdRaw != null && variantIdRaw !== ""
      ? parseInt(String(variantIdRaw), 10)
      : undefined;

  const cookie = c.req.header("Cookie");
  const cart = getCartFromCookie(cookie);
  const nextCart = removeFromCartDict(cart, productId, variantId);

  setCartResponse(c, nextCart);
  const data = await buildCartData(c, nextCart);
  return c.json(data);
}

export async function postApplyCoupon(c: Context<{ Bindings: Env }>) {
  let body: { code?: string };
  try {
    body = await c.req.json();
  } catch {
    body = {};
  }
  const code = (body.code ?? "").trim();
  if (!code) return c.json({ error: "Code is required" }, 400);

  const cookie = c.req.header("Cookie");
  const cart = getCartFromCookie(cookie);
  const data = await buildCartData(c, cart);
  if (!data.items.length || data.subtotal_cents <= 0) {
    return c.json({ error: "Cart is empty" }, 400);
  }

  const promo = await findValidPromotionByCode(c, code);
  if (!promo) {
    return c.json({ error: "Invalid or expired code" }, 400);
  }

  const eligibleLines = (data.items ?? [])
    .filter((i) => isProductEligibleForPromotion(i.id, i.name, i.slug, promo))
    .map((i) => ({ productId: i.id, productName: i.name, productSlug: i.slug, lineTotalCents: i.line_total_cents }));
  const discountCents = calculatePromotionDiscount(eligibleLines, promo);

  c.header("Set-Cookie", setCouponCookie(code.toUpperCase()));
  return c.json({
    success: true,
    code: promo.code ?? code.toUpperCase(),
    discountCents,
  });
}

export async function postRemoveCoupon(c: Context) {
  c.header("Set-Cookie", clearCouponCookie());
  return c.json({ success: true });
}

/** Clear cart after payment succeeded. Call from success page when redirect_status=succeeded. */
export async function postClearAfterPaid(c: Context<{ Bindings: Env }>) {
  let body: { paymentIntentId?: string };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid request" }, 400);
  }
  const piId = (body.paymentIntentId ?? "").trim();
  if (!piId) return c.json({ error: "paymentIntentId required" }, 400);

  const db = getDb(c.env.DATABASE_URL);
  const [ord] = await db
    .select()
    .from(order)
    .where(eq(order.stripePaymentIntentId, piId))
    .limit(1);

  if (!ord || ord.status !== "paid") {
    return c.json({ success: false, message: "Order not paid" });
  }

  setCartResponse(c, {});
  c.res.headers.append("Set-Cookie", clearCouponCookie());
  return c.json({ success: true });
}

export async function postEstimateShipping(c: Context<{ Bindings: Env }>) {
  let body: { postcode?: string; country?: string };
  try {
    body = await c.req.json();
  } catch {
    body = {};
  }
  const postcode = (body.postcode ?? "").trim();
  const country = (body.country ?? "").trim().toUpperCase().slice(0, 2);

  const cookie = c.req.header("Cookie");
  const cart = getCartFromCookie(cookie);
  const data = await buildCartData(c, cart);
  if (!data.items.length) return c.json({ success: false, error: "Cart is empty" }, 400);

  // Simplified shipping: NL PostNL rates, others flat international
  const INTERNATIONAL_FLAT_CENTS = 1500;
  const SHIPPING_RATES: [number, number, string][] = [
    [2000, 450, "Letterbox packet"],
    [5000, 725, "Small parcel"],
    [10000, 800, "Medium parcel"],
    [20000, 1200, "Large parcel"],
    [30000, 1750, "Extra large parcel"],
  ];

  let shippingCents = 0;
  let label = "";

  if (country === "NL") {
    const valid = /^[1-9][0-9]{3}\s?[A-Za-z]{2}$/i.test(postcode.replace(/\s/g, ""));
    if (!valid) {
      return c.json(
        {
          success: false,
          error: "For Netherlands, use postcode format: 4 digits, 2 letters (e.g. 1234 AB).",
        },
        400
      );
    }
    if (data.subtotal_cents >= FREE_SHIPPING_THRESHOLD_CENTS) {
      shippingCents = 0;
      label = "PostNL (free shipping)";
    } else {
      let found = false;
      for (const [maxWeight, price, desc] of SHIPPING_RATES) {
        if (data.total_weight_grams <= maxWeight) {
          shippingCents = price;
          label = `PostNL — ${desc}`;
          found = true;
          break;
        }
      }
      if (!found) {
        shippingCents = 1750;
        label = "PostNL — Extra large parcel";
      }
    }
  } else {
    shippingCents = INTERNATIONAL_FLAT_CENTS;
    label = "International shipping";
  }

  const totalCents = data.subtotal_cents + shippingCents;
  return c.json({
    success: true,
    postcode:
      country === "NL"
        ? (() => {
            const c = postcode.replace(/\s/g, "").toUpperCase().slice(0, 6);
            return c.length >= 4 ? `${c.slice(0, 4)} ${c.slice(4)}` : postcode;
          })()
        : postcode,
    shipping_cents: shippingCents,
    shipping_formatted: formatCents(shippingCents),
    shipping_description: label,
    subtotal_cents: data.subtotal_cents,
    subtotal_formatted: data.subtotal_formatted,
    total_cents: totalCents,
    total_formatted: formatCents(totalCents),
    options: [{ carrier: "postnl", label, price_cents: shippingCents, eta_days: 2 }],
  });
}
