"use client";

import Link from "next/link";
import { useCart } from "@/hooks/useCart";
import { djangoMediaUrl } from "@/lib/django";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { buttonClasses, Container } from "@/components/ui";

const CARD =
  "rounded-[var(--radius-card)] border border-slate-200/70 bg-white shadow-[var(--shadow-soft)]";

export default function CartPage() {
  const { cart, loading, updateItem, removeItem } = useCart();

  if (loading) {
    return (
      <div className="min-h-screen surface-wash text-slate-900">
        <Container className="py-20">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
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
          <div className="text-center py-12">
            <ShoppingBag size={64} className="text-slate-300 mx-auto mb-4" strokeWidth={1} />
            <h1 className="text-2xl font-semibold text-slate-900 mb-2">Your cart is empty</h1>
            <p className="text-slate-500 mb-6">Looks like you haven&apos;t added anything yet.</p>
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
        <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold text-slate-900 mb-6">Your Cart</h1>

      <div className="space-y-4">
        {items.map((item) => (
          <div key={item.id} className={`${CARD} rounded-xl p-4 flex gap-4`}>
            <div className="w-20 h-20 rounded-lg bg-slate-100 border border-slate-200/70 flex items-center justify-center shrink-0 overflow-hidden">
              {item.image_url ? (
                <img
                  src={djangoMediaUrl(item.image_url)}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ShoppingBag size={32} className="text-slate-400" strokeWidth={1} />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <Link href={`/products/${item.slug}`} className="font-medium text-slate-900 hover:underline">
                {item.name}
              </Link>
              <p className="text-slate-500 text-sm">{item.price_formatted} each</p>
              <div className="flex items-center gap-2 mt-2">
                <div className="flex items-center border border-slate-200 rounded text-slate-900">
                  <button
                    onClick={() => updateItem(item.id, item.quantity - 1)}
                    className="px-2 py-1 hover:bg-slate-50 transition-colors"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="px-3 py-1 text-sm min-w-[2rem] text-center">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateItem(item.id, item.quantity + 1)}
                    className="px-2 py-1 hover:bg-slate-50 transition-colors"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <button
                  onClick={() => removeItem(item.id)}
                  className="text-slate-400 hover:text-red-500 p-1 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <div className="text-sm font-medium text-slate-900 shrink-0">
              {item.line_total_formatted}
            </div>
          </div>
        ))}
      </div>

      <div className={`mt-6 ${CARD} rounded-xl p-4 flex justify-between items-center`}>
        <span className="text-lg font-semibold text-slate-900">Subtotal</span>
        <span className="text-lg font-semibold text-slate-900">{cart?.subtotal_formatted}</span>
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
        </div>
      </Container>
    </div>
  );
}
