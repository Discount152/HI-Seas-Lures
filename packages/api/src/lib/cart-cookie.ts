/**
 * Cart cookie - stores { "product_id" or "product_id:variant_id": quantity }
 * Uses base64 JSON. For production, consider encrypting with AUTH_SECRET.
 */
const CART_COOKIE = "hi_cart";
const MAX_QTY = 99;

export type CartDict = Record<string, number>;

function cartKey(productId: number, variantId?: number | null): string {
  return variantId != null ? `${productId}:${variantId}` : `${productId}`;
}

function parseCartKey(key: string): { productId: number; variantId?: number } {
  const parts = key.split(":", 2);
  const productId = parseInt(parts[0], 10);
  const variantId = parts[1] ? parseInt(parts[1], 10) : undefined;
  return { productId, variantId: isNaN(variantId as number) ? undefined : variantId };
}

export function getCartFromCookie(cookieHeader: string | undefined): CartDict {
  if (!cookieHeader) return {};
  const match = cookieHeader.match(new RegExp(`${CART_COOKIE}=([^;]+)`));
  if (!match) return {};
  try {
    const decoded = atob(decodeURIComponent(match[1]));
    const parsed = JSON.parse(decoded) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const out: CartDict = {};
      for (const [k, v] of Object.entries(parsed)) {
        const q = typeof v === "number" ? Math.min(Math.max(0, Math.floor(v)), MAX_QTY) : 0;
        if (q > 0 && /^\d+(:\d+)?$/.test(String(k))) out[k] = q;
      }
      return out;
    }
  } catch {
    /* ignore */
  }
  return {};
}

export function setCartCookie(cart: CartDict): string {
  const encoded = encodeURIComponent(btoa(JSON.stringify(cart)));
  // SameSite=None; Secure required for cross-origin (storefront workers.dev → api.hi-seaslures.com)
  return `${CART_COOKIE}=${encoded}; Path=/; SameSite=None; Secure; Max-Age=2592000`; // 30 days
}

export function addToCartDict(
  cart: CartDict,
  productId: number,
  qty: number,
  variantId?: number | null
): CartDict {
  const key = cartKey(productId, variantId);
  const next = { ...cart };
  const current = next[key] ?? 0;
  next[key] = Math.min(current + qty, MAX_QTY);
  if (next[key] <= 0) delete next[key];
  return next;
}

export function setCartDictQty(
  cart: CartDict,
  productId: number,
  qty: number,
  variantId?: number | null
): CartDict {
  const key = cartKey(productId, variantId);
  const next = { ...cart };
  const clamped = Math.min(Math.max(0, qty), MAX_QTY);
  if (clamped <= 0) delete next[key];
  else next[key] = clamped;
  return next;
}

export function removeFromCartDict(
  cart: CartDict,
  productId: number,
  variantId?: number | null
): CartDict {
  const key = cartKey(productId, variantId);
  const next = { ...cart };
  delete next[key];
  return next;
}

export { parseCartKey };

const COUPON_COOKIE = "hi_coupon";

export function getCouponFromCookie(cookieHeader: string | undefined): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(new RegExp(`${COUPON_COOKIE}=([^;]+)`));
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]).trim() || null;
  } catch {
    return null;
  }
}

export function setCouponCookie(code: string | null): string {
  if (!code || !code.trim()) {
    return `${COUPON_COOKIE}=; Path=/; SameSite=None; Secure; Max-Age=0`;
  }
  return `${COUPON_COOKIE}=${encodeURIComponent(code.trim())}; Path=/; SameSite=None; Secure; Max-Age=2592000`;
}

export function clearCouponCookie(): string {
  return `${COUPON_COOKIE}=; Path=/; SameSite=None; Secure; Max-Age=0`;
}
