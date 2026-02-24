"use client";

import { useState } from "react";
import Link from "next/link";
import { X, ShoppingBag } from "lucide-react";
import { buttonClasses, Button } from "@/components/ui";
import { useCart } from "@/hooks/useCart";
import { CartItem } from "@/components/cart/CartItem";
import { CartShippingEstimate } from "@/components/cart/CartShippingEstimate";

export default function CartDrawer() {
  const { cart, drawerOpen, closeDrawer, updateItem, removeItem } = useCart();

  const items = cart?.items ?? [];
  const isEmpty = items.length === 0;
  const subtotalFormatted = cart?.subtotal_formatted ?? "€0.00";
  const subtotalCents = cart?.subtotal_cents ?? 0;

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/60 z-[60] transition-opacity duration-300 ${
          drawerOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        onClick={closeDrawer}
      />

      {/* Drawer */}
      <aside
        className={`fixed top-0 right-0 h-full w-full sm:w-96 z-[70] flex flex-col transition-transform duration-300 ease-out ${
          drawerOpen ? "translate-x-0" : "translate-x-full"
        }`}
        style={{
          background: "rgba(15,22,35,.98)",
          borderLeft: "1px solid rgba(255,255,255,.08)",
        }}
      >
        {/* Header */}
        <header className="p-4 border-b border-white/10 flex items-center justify-between shrink-0">
          <h2 className="text-lg font-semibold">Your Cart</h2>
          <button
            onClick={closeDrawer}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center -m-2 text-white/70 hover:text-white"
            aria-label="Close cart"
          >
            <X size={24} />
          </button>
        </header>

        {/* Free shipping progress */}
        {cart && cart.free_shipping_threshold_cents > 0 && !isEmpty && (
          <div className="px-4 py-3 border-b border-white/10">
            <div className="text-xs text-white/70 mb-2">
              {cart.free_shipping_remaining_cents ? (
                <span>
                  Add {cart.free_shipping_remaining_formatted} more for free
                  shipping!
                </span>
              ) : (
                <span>You&apos;ve qualified for free shipping!</span>
              )}
            </div>
            <div className="w-full bg-white/10 rounded-full h-1.5">
              <div
                className="bg-green-500 h-1.5 rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(
                    cart.free_shipping_remaining_cents
                      ? ((cart.free_shipping_threshold_cents -
                          cart.free_shipping_remaining_cents) /
                          cart.free_shipping_threshold_cents) *
                          100
                      : 100,
                    100
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Items */}
        {isEmpty ? (
          <div className="flex-1 flex flex-col items-center justify-center p-4">
            <ShoppingBag size={64} className="text-white/70 mb-4" strokeWidth={1} />
            <p className="text-lg mb-2">Your cart is empty</p>
            <p className="text-white/70 text-sm mb-6">
              Looks like you haven&apos;t added anything yet.
            </p>
            <Link
              href="/products"
              onClick={closeDrawer}
              className={buttonClasses({ variant: "primaryInvert", size: "sm" })}
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-4 space-y-0">
              {items.map((item) => (
                <CartItem
                  key={item.variant_id != null ? `${item.id}-${item.variant_id}` : String(item.id)}
                  item={item}
                  onUpdate={updateItem}
                  onRemove={removeItem}
                />
              ))}
            </div>

            {/* Footer */}
            <footer className="p-4 border-t border-white/10 shrink-0">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-white/70">Subtotal</span>
                  <span>{subtotalFormatted}</span>
                </div>

                {/* Shipping estimation */}
                <CartShippingEstimate />

                {/* Total */}
                <div className="flex justify-between font-semibold pt-3 border-t border-white/10 text-base">
                  <span>Total</span>
                  <span>{subtotalFormatted}</span>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <Link
                  href="/checkout"
                  onClick={closeDrawer}
                  className={buttonClasses({
                    variant: "primaryInvert",
                    size: "md",
                    className: "block w-full text-center",
                  })}
                >
                  Checkout
                </Link>
                <Button
                  type="button"
                  variant="secondaryInvert"
                  size="md"
                  className="w-full"
                  onClick={closeDrawer}
                >
                  Continue Shopping
                </Button>
              </div>
            </footer>
          </>
        )}
      </aside>
    </>
  );
}
