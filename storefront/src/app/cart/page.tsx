"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/hooks/useCart";
import { applyCoupon, removeCoupon } from "@/lib/api";
import { djangoMediaUrl } from "@/lib/django";
import { buttonClasses, Container } from "@/components/ui";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";

export default function CartPage() {
  const { cart, loading, updateItem, removeItem } = useCart();
  const [promoInput, setPromoInput] = useState("");
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [appliedDiscountCents, setAppliedDiscountCents] = useState(0);
  const [promoError, setPromoError] = useState("");
  const [promoLoading, setPromoLoading] = useState(false);

  async function handleApplyCoupon() {
    const code = promoInput.trim();
    if (!code) return;
    setPromoError("");
    setPromoLoading(true);
    try {
      const res = await applyCoupon(code);
      setAppliedCode(res.code);
      setAppliedDiscountCents(res.discountCents);
      setPromoInput("");
    } catch (err: unknown) {
      setPromoError(err && typeof err === "object" && "message" in err ? String((err as { message: string }).message) : "Invalid or expired code");
    } finally {
      setPromoLoading(false);
    }
  }

  async function handleRemoveCoupon() {
    setPromoLoading(true);
    try {
      await removeCoupon();
      setAppliedCode(null);
      setAppliedDiscountCents(0);
      setPromoError("");
    } finally {
      setPromoLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen surface-wash text-slate-900">
        <Container className="py-20 pb-12">
          <div className="flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
          </div>
        </Container>
      </div>
    );
  }

  const items = cart?.items ?? [];

  if (items.length === 0) {
    return (
      <div className="min-h-screen surface-wash text-slate-900">
        <Container className="py-12 pb-12">
          <div className="text-center py-20">
            <ShoppingBag size={64} className="text-slate-400 mx-auto mb-4" strokeWidth={1} />
            <h1 className="text-2xl font-semibold text-slate-900 mb-2">Your cart is empty</h1>
            <p className="text-slate-600 mb-6">Looks like you haven&apos;t added anything yet.</p>
            <Link href="/shop" className={buttonClasses({ variant: "primary", size: "md" })}>
              Start Shopping
            </Link>
          </div>
        </Container>
      </div>
    );
  }

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <Container className="py-12 pb-12">
        <h1 className="text-2xl font-semibold text-slate-900 mb-6">Your Cart</h1>

        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.variant_id != null ? `${item.id}-${item.variant_id}` : String(item.id)}
              className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-4 shadow-[var(--shadow-soft)] flex gap-4"
            >
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200/70 bg-slate-50 flex items-center justify-center">
                {item.image_url ? (
                  <img
                    src={djangoMediaUrl(item.image_url)}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ShoppingBag size={32} className="text-slate-400" strokeWidth={1} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/products/${item.slug}`} className="font-medium text-slate-900 hover:underline">
                  {item.name}
                  {item.variant_display_name ? ` (${item.variant_display_name})` : ""}
                </Link>
                <p className="text-slate-600 text-sm">{item.price_formatted} each</p>
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex items-center overflow-hidden rounded-md border border-slate-200/70 bg-white">
                    <button
                      onClick={() => updateItem(item.id, item.quantity - 1, item.variant_id)}
                      className="p-2 hover:bg-slate-100 text-slate-700"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="min-w-[2rem] px-3 py-1 text-center text-sm text-slate-900">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateItem(item.id, item.quantity + 1, item.variant_id)}
                      className="p-2 hover:bg-slate-100 text-slate-700"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <button
                    onClick={() => removeItem(item.id, item.variant_id)}
                    className="p-1 text-slate-500 hover:text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <div className="shrink-0 text-sm font-medium text-slate-900">
                {item.line_total_formatted}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2 rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-4 shadow-[var(--shadow-soft)]">
            <label htmlFor="promo-code" className="sr-only">Promo code</label>
            <input
              id="promo-code"
              type="text"
              value={promoInput}
              onChange={(e) => { setPromoInput(e.target.value); setPromoError(""); }}
              placeholder="Promo code"
              disabled={!!appliedCode}
              className="flex-1 rounded-md border border-slate-200/70 px-3 py-2 text-slate-900 placeholder-slate-400 disabled:bg-slate-50"
            />
            {appliedCode ? (
              <button
                type="button"
                onClick={handleRemoveCoupon}
                disabled={promoLoading}
                className={buttonClasses({ variant: "secondary", size: "md" })}
              >
                Remove
              </button>
            ) : (
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={promoLoading || !promoInput.trim()}
                className={buttonClasses({ variant: "secondary", size: "md" })}
              >
                {promoLoading ? "Applying…" : "Apply"}
              </button>
            )}
          </div>
          {promoError && <p className="text-sm text-red-600">{promoError}</p>}
        </div>

        <div className="mt-6 space-y-2 rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-4 shadow-[var(--shadow-soft)]">
          <div className="flex justify-between text-slate-900">
            <span>Subtotal</span>
            <span>{cart?.subtotal_formatted}</span>
          </div>
          {appliedCode && appliedDiscountCents > 0 && (
            <div className="flex justify-between text-green-600">
              <span>Promo ({appliedCode})</span>
              <span>-€{(appliedDiscountCents / 100).toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-lg font-semibold text-slate-900 pt-2 border-t border-slate-200/70">
            <span>{appliedCode ? "Estimated total" : "Subtotal"}</span>
            <span>
              €{((cart!.subtotal_cents - appliedDiscountCents) / 100).toFixed(2)}
            </span>
          </div>
        </div>

        <div className="mt-4 flex gap-4">
          <Link
            href="/shop"
            className={buttonClasses({ variant: "secondary", size: "md", className: "flex-1 text-center" })}
          >
            Continue Shopping
          </Link>
          <Link
            href="/checkout"
            className={buttonClasses({ variant: "primary", size: "md", className: "flex-1 text-center" })}
          >
            Checkout
          </Link>
        </div>
      </Container>
    </div>
  );
}
