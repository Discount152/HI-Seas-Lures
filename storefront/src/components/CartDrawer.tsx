"use client";

import { useState } from "react";
import Link from "next/link";
import { X, Trash2, Minus, Plus, ShoppingBag } from "lucide-react";
import { buttonClasses, Button, Input } from "@/components/ui";
import { useCart } from "@/hooks/useCart";
import { djangoMediaUrl } from "@/lib/django";
import { estimateShipping } from "@/lib/api";

export default function CartDrawer() {
  const { cart, drawerOpen, closeDrawer, updateItem, removeItem } = useCart();
  const [postcode, setPostcode] = useState("");
  const [shippingResult, setShippingResult] = useState<{
    cents: number;
    formatted: string;
    description: string;
  } | null>(null);
  const [shippingError, setShippingError] = useState("");

  const items = cart?.items ?? [];
  const isEmpty = items.length === 0;
  const subtotalFormatted = cart?.subtotal_formatted ?? "€0.00";
  const subtotalCents = cart?.subtotal_cents ?? 0;

  async function handleEstimateShipping() {
    if (!postcode.trim()) {
      setShippingError("Please enter a postcode");
      setShippingResult(null);
      return;
    }
    try {
      const data = await estimateShipping(postcode);
      if (data.success) {
        setShippingResult({
          cents: data.shipping_cents!,
          formatted: data.shipping_formatted!,
          description: data.shipping_description!,
        });
        setShippingError("");
      } else {
        setShippingError(data.error || "Could not calculate shipping");
        setShippingResult(null);
      }
    } catch (err) {
      setShippingError("Error calculating shipping");
      setShippingResult(null);
    }
  }

  const totalCents = subtotalCents + (shippingResult?.cents ?? 0);
  const totalFormatted = `€${(totalCents / 100).toFixed(2)}`;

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
                <div
                  key={item.id}
                  className="flex gap-3 py-3 border-b border-white/10"
                >
                  {/* Image */}
                  <div className="w-20 h-20 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                    {item.image_url ? (
                      <img
                        src={djangoMediaUrl(item.image_url)}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ShoppingBag size={32} className="text-white/70" strokeWidth={1} />
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-sm truncate">{item.name}</h3>
                    <p className="text-white/70 text-sm">{item.price_formatted}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex items-center border border-white/20 rounded">
                        <button
                          onClick={() =>
                            updateItem(item.id, item.quantity - 1)
                          }
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center px-2 py-1 hover:bg-white/10"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="px-3 py-1 text-sm min-w-[2rem] text-center flex items-center min-h-[44px]">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() =>
                            updateItem(item.id, item.quantity + 1)
                          }
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center px-2 py-1 hover:bg-white/10"
                          aria-label="Increase quantity"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center text-white/70 hover:text-red-400 p-2"
                        aria-label="Remove item"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Line total */}
                  <div className="text-sm font-medium shrink-0">
                    {item.line_total_formatted}
                  </div>
                </div>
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
                <div className="pt-3 border-t border-white/10">
                  <label className="text-white/70 text-xs block mb-2">
                    Estimate Shipping
                  </label>
                  <div className="flex gap-2">
                    <Input
                      type="text"
                      tone="dark"
                      value={postcode}
                      onChange={(e) => setPostcode(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleEstimateShipping();
                        }
                      }}
                      placeholder="1234 AB"
                      className="flex-1 rounded px-3 py-2 text-sm"
                    />
                    <Button
                      type="button"
                      variant="secondaryInvert"
                      size="sm"
                      onClick={handleEstimateShipping}
                    >
                      Calculate
                    </Button>
                  </div>
                  {shippingResult && (
                    <div className="mt-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-white/70">Shipping</span>
                        <span>{shippingResult.formatted}</span>
                      </div>
                      <div className="text-xs text-white/70 mt-1">
                        {shippingResult.description}
                      </div>
                    </div>
                  )}
                  {shippingError && (
                    <p className="mt-2 text-red-400 text-xs">{shippingError}</p>
                  )}
                </div>

                {/* Total */}
                <div className="flex justify-between font-semibold pt-3 border-t border-white/10 text-base">
                  <span>Total</span>
                  <span>{totalFormatted}</span>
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
