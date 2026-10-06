/**
 * Checkout handlers - init-payment, update-payment, validate-address, create-order
 * Uses cart from cookie; no session.
 */
import type { Context } from "hono";
import { eq, and, inArray } from "drizzle-orm";
import Stripe from "stripe";
import { getDb } from "../db";
import { product, productImage, productVariant, stockLevel, order, orderItem } from "../schema/store";
import { getCartFromCookie, getCouponFromCookie, clearCouponCookie, setCartCookie, parseCartKey, type CartDict } from "../lib/cart-cookie";
import {
  findValidPromotionByCode,
  isProductEligibleForPromotion,
  calculatePromotionDiscount,
} from "../lib/promotion-eligibility";
import { getShippingOptions } from "../lib/shipping";
import { getAuthenticatedUser } from "../lib/auth";
import type { Env } from "../env";

type CartLine = {
  productId: number;
  productName: string;
  unitPriceCents: number;
  weightGrams: number;
  vatRate: number;
  quantity: number;
  lineTotalCents: number;
  vatCents: number;
};

async function buildCartLines(
  c: Context<{ Bindings: Env }>,
  cart: CartDict
): Promise<{ lines: CartLine[]; subtotalCents: number; totalWeightGrams: number; cartError?: string }> {
  if (Object.keys(cart).length === 0) {
    return { lines: [], subtotalCents: 0, totalWeightGrams: 0 };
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
  const missingIds = [...productIds].filter((id) => !productMap.has(id));
  if (missingIds.length > 0) {
    const marked = await db
      .select({ id: product.id })
      .from(product)
      .where(and(inArray(product.id, missingIds), eq(product.markedForDeletion, true)));
    if (marked.length > 0) {
      return {
        lines: [],
        subtotalCents: 0,
        totalWeightGrams: 0,
        cartError: "Some items in your cart are no longer available. Please remove them and try again.",
      };
    }
  }
  const variants =
    variantIds.length > 0
      ? await db.select().from(productVariant).where(inArray(productVariant.id, variantIds))
      : [];
  const variantMap = new Map(variants.map((v) => [v.id, v]));

  const lines: CartLine[] = [];
  let subtotalCents = 0;
  let totalWeightGrams = 0;

  for (const [key, qty] of Object.entries(cart)) {
    const { productId, variantId } = parseCartKey(key);
    const p = productMap.get(productId);
    if (!p || qty <= 0) continue;

    let unitCents = p.priceCents;
    if (variantId != null) {
      const v = variantMap.get(variantId);
      if (v && v.productId === productId) {
        unitCents = p.priceCents;
      }
    }

    const lineTotal = unitCents * qty;
    const vatRate = p.vatRate ?? 21;
    const vatCents = Math.round(lineTotal * vatRate / 100);
    const weight = (p.weightGrams ?? 500) * qty;

    subtotalCents += lineTotal;
    totalWeightGrams += weight;

    lines.push({
      productId: p.id,
      productName: p.name,
      unitPriceCents: unitCents,
      weightGrams: p.weightGrams ?? 500,
      vatRate,
      quantity: qty,
      lineTotalCents: lineTotal,
      vatCents,
    });
  }

  return { lines, subtotalCents, totalWeightGrams };
}

async function getAvailableQuantity(db: ReturnType<typeof getDb>, productId: number): Promise<number> {
  const [level] = await db
    .select()
    .from(stockLevel)
    .where(and(eq(stockLevel.productId, productId), eq(stockLevel.locationId, "main")));
  return level ? (level.quantity ?? 0) - (level.reservedQuantity ?? 0) : 0;
}

export async function postInitPayment(c: Context<{ Bindings: Env }>) {
  const stripeSecret = c.env.STRIPE_SECRET_KEY;
  if (!stripeSecret) return c.json({ error: "Stripe secret key not configured" }, 500);

  const cookie = c.req.header("Cookie");
  const cart = getCartFromCookie(cookie);
  const cartResult = await buildCartLines(c, cart);
  const { lines, subtotalCents, cartError } = cartResult;
  if (cartError) return c.json({ error: cartError }, 400);
  if (lines.length === 0) return c.json({ error: "Cart is empty" }, 400);

  let discountCents = 0;
  let appliedCouponCode: string | undefined;
  const couponCode = getCouponFromCookie(cookie);
  if (couponCode) {
    const promo = await findValidPromotionByCode(c, couponCode);
    if (promo) {
      const db = getDb(c.env.DATABASE_URL);
      const productRows = await db
        .select({ id: product.id, name: product.name, slug: product.slug })
        .from(product)
        .where(inArray(product.id, lines.map((l) => l.productId)));
      const productMap = new Map(productRows.map((p) => [p.id, p]));
      const eligibleLines = lines
        .filter((l) => {
          const p = productMap.get(l.productId);
          return p && isProductEligibleForPromotion(l.productId, p.name, p.slug, promo as any);
        })
        .map((l) => {
          const p = productMap.get(l.productId)!;
          return { productId: l.productId, productName: l.productName, productSlug: p.slug, lineTotalCents: l.lineTotalCents };
        });
      discountCents = calculatePromotionDiscount(eligibleLines, promo as any);
      appliedCouponCode = promo.code ?? couponCode;
    }
  }
  const amountCents = Math.max(0, subtotalCents - discountCents);

  try {
    const stripe = new Stripe(stripeSecret);
    const intent = await stripe.paymentIntents.create({
      amount: amountCents,
      currency: "eur",
      automatic_payment_methods: { enabled: true },
    });

    const taxCents = lines.reduce((sum, l) => sum + Math.round(l.lineTotalCents * (l.vatRate / 100)), 0);
    return c.json({
      clientSecret: intent.client_secret,
      paymentIntentId: intent.id,
      discountCents,
      isMember: false,
      taxCents,
      ...(appliedCouponCode && { appliedCouponCode }),
    });
  } catch (err: any) {
    return c.json({ error: err?.message ?? "Stripe error" }, 500);
  }
}

export async function postUpdatePayment(c: Context<{ Bindings: Env }>) {
  const stripeSecret = c.env.STRIPE_SECRET_KEY;
  if (!stripeSecret) return c.json({ error: "Stripe secret key not configured" }, 500);

  let body: { paymentIntentId?: string; postcode?: string; country?: string; shipping_cents?: number };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid request" }, 400);
  }

  const piId = (body.paymentIntentId ?? "").trim();
  if (!piId) return c.json({ error: "paymentIntentId is required" }, 400);

  const postcode = (body.postcode ?? "").trim();
  const country = (body.country ?? "").trim().toUpperCase().slice(0, 2);
  const clientShippingCents = body.shipping_cents;

  const cookie = c.req.header("Cookie");
  const cart = getCartFromCookie(cookie);
  const cartResult = await buildCartLines(c, cart);
  const { lines, subtotalCents, totalWeightGrams, cartError } = cartResult;
  if (cartError) return c.json({ error: cartError }, 400);
  if (lines.length === 0) return c.json({ error: "Cart is empty" }, 400);

  let shippingCents: number;
  try {
    const options = getShippingOptions(totalWeightGrams, subtotalCents, country, postcode);
    if (clientShippingCents != null && options.some((o) => o.price_cents === clientShippingCents)) {
      shippingCents = clientShippingCents;
    } else {
      shippingCents = options[0].price_cents;
    }
  } catch {
    shippingCents = 0;
  }

  const discountCents = 0;
  const totalCents = subtotalCents - discountCents + shippingCents;

  try {
    const stripe = new Stripe(stripeSecret);
    await stripe.paymentIntents.update(piId, { amount: totalCents });
    return c.json({ success: true, total_cents: totalCents });
  } catch (err: any) {
    return c.json({ error: err?.message ?? "Stripe error" }, 500);
  }
}

export async function postValidateAddress(c: Context) {
  return c.json({ suggested: null });
}

export async function postCreateOrder(c: Context<{ Bindings: Env }>) {
  const stripeSecret = c.env.STRIPE_SECRET_KEY;
  if (!stripeSecret) return c.json({ error: "Stripe secret key not configured" }, 500);

  let body: {
    paymentIntentId?: string;
    email?: string;
    phone?: string;
    shipping_name?: string;
    shipping_street?: string;
    shipping_city?: string;
    shipping_state?: string;
    postcode?: string;
    country?: string;
  };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid request" }, 400);
  }

  const piId = (body.paymentIntentId ?? "").trim();
  if (!piId) return c.json({ error: "paymentIntentId is required" }, 400);

  const email = (body.email ?? "").trim();
  const phone = (body.phone ?? "").trim();
  const shippingName = (body.shipping_name ?? "").trim();
  const shippingStreet = (body.shipping_street ?? "").trim();
  const shippingCity = (body.shipping_city ?? "").trim();
  const shippingState = (body.shipping_state ?? "").trim();
  const postcode = (body.postcode ?? "").trim();
  const shippingCountry = (body.country ?? "").trim().toUpperCase().slice(0, 2);

  const missing: string[] = [];
  if (!email || !email.includes("@")) missing.push("email");
  if (!shippingName) missing.push("shipping_name");
  if (!shippingStreet) missing.push("shipping_street");
  if (!shippingCity) missing.push("shipping_city");
  if (!postcode) missing.push("postcode");
  if (!shippingCountry || shippingCountry.length !== 2) missing.push("country");
  if (missing.length > 0) {
    return c.json({ error: `Missing required fields: ${missing.join(", ")}` }, 400);
  }

  const cookie = c.req.header("Cookie");
  const cart = getCartFromCookie(cookie);
  const cartResult = await buildCartLines(c, cart);
  const { lines, subtotalCents, totalWeightGrams, cartError } = cartResult;
  if (cartError) return c.json({ error: cartError }, 400);
  if (lines.length === 0) return c.json({ error: "Cart is empty" }, 400);

  let shippingCents: number;
  try {
    const options = getShippingOptions(totalWeightGrams, subtotalCents, shippingCountry, postcode);
    shippingCents = options[0].price_cents;
  } catch {
    shippingCents = 0;
  }

  const discountCents = 0;
  const totalCents = subtotalCents - discountCents + shippingCents;
  if (totalCents <= 0) return c.json({ error: "Invalid order total" }, 400);

  const db = getDb(c.env.DATABASE_URL);
  const allowOutOfStock = c.env.ALLOW_ADD_OUT_OF_STOCK === "true";
  const authUser = await getAuthenticatedUser(c);

  const existing = await db.select().from(order).where(eq(order.stripePaymentIntentId, piId)).limit(1);
  if (existing.length > 0) {
    return c.json({ orderId: existing[0].id });
  }

  for (const line of lines) {
    const available = await getAvailableQuantity(db, line.productId);
    if (!allowOutOfStock && (available <= 0 || line.quantity > available)) {
      return c.json({
        error: "Some items are out of stock or quantity exceeds availability. Please update your cart.",
      }, 400);
    }
  }

  const totalVatCents = lines.reduce((s, l) => s + l.vatCents, 0);

  const isTest = stripeSecret.startsWith("sk_test_");
  const [newOrder] = await db
    .insert(order)
    .values({
      userId: authUser ? (authUser.id ?? parseInt(authUser.sub ?? "0", 10)) : null,
      status: "pending",
      currency: "EUR",
      email,
      phone: phone || "",
      shippingName,
      shippingStreet,
      shippingCity,
      shippingState: shippingState || "",
      shippingPostcode: postcode,
      shippingCountry: shippingCountry || "US",
      subtotalCents,
      discountCents,
      shippingCents,
      totalCents,
      totalVatCents,
      invoiceNumber: null,
      customerVatId: "",
      simplifiedInvoice: false,
      stripePaymentIntentId: piId,
      isTest,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning({ id: order.id });

  if (!newOrder) return c.json({ error: "Failed to create order" }, 500);

  for (const line of lines) {
    await db.insert(orderItem).values({
      orderId: newOrder.id,
      productId: line.productId,
      productName: line.productName,
      unitPriceCents: line.unitPriceCents,
      weightGrams: line.weightGrams,
      vatRatePercent: line.vatRate,
      vatCents: line.vatCents,
      quantity: line.quantity,
      lineTotalCents: line.lineTotalCents,
    });
  }

  try {
    const stripe = new Stripe(stripeSecret);
    await stripe.paymentIntents.update(piId, { metadata: { order_id: String(newOrder.id) } });
  } catch (err: any) {
    return c.json({ error: err?.message ?? "Failed to update payment intent" }, 500);
  }

  return c.json({ orderId: newOrder.id });
}
