"use client";

import Link from "next/link";
import { useCart } from "@/hooks/useCart";
import { djangoMediaUrl } from "@/lib/django";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";

export default function CartPage() {
  const { cart, loading, updateItem, removeItem } = useCart();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
      </div>
    );
  }

  const items = cart?.items ?? [];

  if (items.length === 0) {
    return (
      <div className="text-center py-20">
        <ShoppingBag size={64} className="muted mx-auto mb-4" strokeWidth={1} />
        <h1 className="text-2xl font-semibold mb-2">Your cart is empty</h1>
        <p className="muted mb-6">Looks like you haven&apos;t added anything yet.</p>
        <Link
          href="/shop"
          className="px-6 py-3 bg-white text-black rounded font-medium hover:bg-white/90"
        >
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Your Cart</h1>

      <div className="space-y-4">
        {items.map((item) => (
          <div key={item.id} className="card rounded-xl p-4 flex gap-4">
            <div className="w-20 h-20 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
              {item.image_url ? (
                <img
                  src={djangoMediaUrl(item.image_url)}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ShoppingBag size={32} className="muted" strokeWidth={1} />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <Link href={`/products/${item.slug}`} className="font-medium hover:underline">
                {item.name}
              </Link>
              <p className="muted text-sm">{item.price_formatted} each</p>
              <div className="flex items-center gap-2 mt-2">
                <div className="flex items-center border border-white/20 rounded">
                  <button
                    onClick={() => updateItem(item.id, item.quantity - 1)}
                    className="px-2 py-1 hover:bg-white/10"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="px-3 py-1 text-sm min-w-[2rem] text-center">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateItem(item.id, item.quantity + 1)}
                    className="px-2 py-1 hover:bg-white/10"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <button
                  onClick={() => removeItem(item.id)}
                  className="muted hover:text-red-400 p-1"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <div className="text-sm font-medium shrink-0">
              {item.line_total_formatted}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 card rounded-xl p-4 flex justify-between items-center">
        <span className="text-lg font-semibold">Subtotal</span>
        <span className="text-lg font-semibold">{cart?.subtotal_formatted}</span>
      </div>

      <div className="mt-4 flex gap-4">
        <Link
          href="/shop"
          className="flex-1 py-3 text-center border border-white/20 rounded font-medium hover:bg-white/10"
        >
          Continue Shopping
        </Link>
        <Link
          href="/checkout"
          className="flex-1 py-3 text-center bg-white text-black rounded font-medium hover:bg-white/90"
        >
          Checkout
        </Link>
      </div>
    </div>
  );
}
