"use client";

import { useEffect } from "react";
import Link from "next/link";
import { X, ShoppingBag } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { CartItem } from "@/components/cart/CartItem";
import { CartShippingEstimate } from "@/components/cart/CartShippingEstimate";
import {
  chromeDrawerBackdrop,
  chromeDrawerBtnPrimary,
  chromeDrawerBtnSecondary,
  chromeDrawerPanel,
  chromeIconClose,
  chromeMutedText,
} from "@/components/navbar/chrome-styles";

export default function CartDrawer() {
  const { cart, drawerOpen, closeDrawer, updateItem, removeItem } = useCart();

  const items = cart?.items ?? [];
  const isEmpty = items.length === 0;
  const subtotalFormatted = cart?.subtotal_formatted ?? "€0.00";

  useEffect(() => {
    if (!drawerOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeDrawer();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [drawerOpen, closeDrawer]);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  return (
    <>
      <div
        className={`${chromeDrawerBackdrop} ${
          drawerOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={closeDrawer}
        aria-hidden={!drawerOpen}
      />

      <aside
        className={`${chromeDrawerPanel} ${
          drawerOpen ? "translate-x-0 pointer-events-auto" : "translate-x-full pointer-events-none"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        aria-hidden={!drawerOpen}
      >
        <header className="relative z-10 flex shrink-0 items-center justify-between border-b border-[rgba(33,27,21,0.14)] p-4">
          <h2 className="text-lg font-semibold text-[#211b15]">Your Cart</h2>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              closeDrawer();
            }}
            className={chromeIconClose}
            aria-label="Close cart"
          >
            <X size={24} aria-hidden />
          </button>
        </header>

        {cart && cart.free_shipping_threshold_cents > 0 && !isEmpty && (
          <div className="border-b border-[rgba(33,27,21,0.14)] px-4 py-3">
            <div className={`mb-2 text-xs ${chromeMutedText}`}>
              {cart.free_shipping_remaining_cents ? (
                <span>
                  Add {cart.free_shipping_remaining_formatted} more for free shipping!
                </span>
              ) : (
                <span>You&apos;ve qualified for free shipping!</span>
              )}
            </div>
            <div className="h-1.5 w-full rounded-sm bg-[rgba(33,27,21,0.08)]">
              <div
                className="h-1.5 rounded-sm bg-[#b0824a] transition-all duration-300"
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

        {isEmpty ? (
          <div className="flex flex-1 flex-col items-center justify-center p-4">
            <ShoppingBag size={64} className={`mb-4 ${chromeMutedText}`} strokeWidth={1} />
            <p className="mb-2 text-lg text-[#211b15]">Your cart is empty</p>
            <p className={`mb-6 text-sm ${chromeMutedText}`}>
              Looks like you haven&apos;t added anything yet.
            </p>
            <Link href="/shop" onClick={closeDrawer} className={chromeDrawerBtnPrimary}>
              Start Shopping
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-0 overflow-y-auto p-4">
              {items.map((item) => (
                <CartItem
                  key={item.variant_id != null ? `${item.id}-${item.variant_id}` : String(item.id)}
                  item={item}
                  onUpdate={updateItem}
                  onRemove={removeItem}
                />
              ))}
            </div>

            <footer className="shrink-0 border-t border-[rgba(33,27,21,0.14)] p-4">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className={chromeMutedText}>Subtotal</span>
                  <span className="text-[#211b15]">{subtotalFormatted}</span>
                </div>

                <CartShippingEstimate />

                <div className="flex justify-between border-t border-[rgba(33,27,21,0.14)] pt-3 text-base font-semibold text-[#211b15]">
                  <span>Total</span>
                  <span>{subtotalFormatted}</span>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <Link href="/checkout" onClick={closeDrawer} className={chromeDrawerBtnPrimary}>
                  Checkout
                </Link>
                <button type="button" className={chromeDrawerBtnSecondary} onClick={closeDrawer}>
                  Continue Shopping
                </button>
              </div>
            </footer>
          </>
        )}
      </aside>
    </>
  );
}
