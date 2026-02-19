"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Elements } from "@stripe/react-stripe-js";
import { stripePromise } from "@/lib/stripe";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { initPaymentIntent, fetchProfile } from "@/lib/api";
import type { ProfileData } from "@/lib/api";
import { djangoMediaUrl } from "@/lib/django";
import CheckoutForm from "@/components/CheckoutForm";

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, loading: cartLoading } = useCart();
  const { isAuthenticated } = useAuth();
  const [clientSecret, setClientSecret] = useState("");
  const [customerSessionSecret, setCustomerSessionSecret] = useState<string | undefined>();
  const [discountCents, setDiscountCents] = useState(0);
  const [isMember, setIsMember] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [initError, setInitError] = useState("");
  const [initializing, setInitializing] = useState(true);
  const [summaryShipping, setSummaryShipping] = useState<{ shippingCents: number; shippingFormatted: string }>({ shippingCents: 0, shippingFormatted: "" });

  useEffect(() => {
    if (cartLoading) return;
    if (!cart || cart.items.length === 0) {
      router.push("/");
      return;
    }

    // Fetch profile if authenticated
    const profilePromise = isAuthenticated
      ? fetchProfile().catch(() => null)
      : Promise.resolve(null);

    // Init payment intent
    Promise.all([
      initPaymentIntent(),
      profilePromise,
    ])
      .then(([paymentData, profileData]) => {
        setClientSecret(paymentData.clientSecret);
        setCustomerSessionSecret(paymentData.customerSessionClientSecret);
        setDiscountCents(paymentData.discountCents);
        setIsMember(paymentData.isMember);
        setProfile(profileData);
      })
      .catch((err) => {
        setInitError(err.message || "Failed to initialize checkout");
      })
      .finally(() => setInitializing(false));
  }, [cart, cartLoading, isAuthenticated, router]);

  if (cartLoading || initializing) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-3" />
          <p className="muted text-sm">Preparing checkout...</p>
        </div>
      </div>
    );
  }

  if (initError) {
    return (
      <div className="text-center py-20">
        <h1 className="text-2xl font-semibold mb-4">Checkout Error</h1>
        <p className="text-red-400 mb-6">{initError}</p>
        <Link href="/cart" className="px-6 py-3 border border-white/20 rounded font-medium hover:bg-white/10">
          Back to Cart
        </Link>
      </div>
    );
  }

  if (!cart || !clientSecret || !stripePromise) {
    return null;
  }

  const elementsOptions: any = {
    clientSecret,
    appearance: {
      theme: "night" as const,
      variables: { colorPrimary: "#ffffff", colorBackground: "#0f1623" },
    },
  };
  if (customerSessionSecret) {
    elementsOptions.customerSessionClientSecret = customerSessionSecret;
  }

  return (
    <div className="max-w-6xl mx-auto">
      <nav className="mb-6">
        <Link href="/cart" className="muted hover:text-white transition-colors">
          ← Back to cart
        </Link>
      </nav>

      <h1 className="text-2xl font-semibold mb-8">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Elements stripe={stripePromise} options={elementsOptions}>
            <CheckoutForm
              cart={cart}
              profile={profile}
              onSummaryChange={(shippingCents, shippingFormatted) =>
                setSummaryShipping({ shippingCents, shippingFormatted })
              }
            />
          </Elements>
        </div>

        {/* Order Summary Sidebar (desktop) */}
        <div className="hidden lg:block lg:col-span-1">
          <div className="card rounded-2xl p-6 sticky top-4">
            <h2 className="text-lg font-semibold mb-4">Order Summary</h2>
            <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
              {cart.items.map((item) => (
                <div key={item.id} className="flex gap-3">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden">
                      {item.image_url ? (
                        <img
                          src={djangoMediaUrl(item.image_url)}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="muted text-xs">No img</div>
                      )}
                    </div>
                    <span className="absolute -top-1 -right-1 bg-white text-black text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.name}</p>
                    <p className="text-xs muted">{item.price_formatted} each</p>
                  </div>
                  <div className="text-sm font-medium">{item.line_total_formatted}</div>
                </div>
              ))}
            </div>
            <div className="border-t border-white/10 pt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="muted">Subtotal</span>
                <span>{cart.subtotal_formatted}</span>
              </div>
              {isMember && discountCents > 0 && (
                <div className="flex justify-between text-sm text-green-400">
                  <span>Member discount (10%)</span>
                  <span>-€{(discountCents / 100).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="muted">Shipping</span>
                <span className={summaryShipping.shippingCents > 0 ? "" : "muted"}>
                  {summaryShipping.shippingFormatted || "—"}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-lg pt-2 border-t border-white/10">
                <span>Total</span>
                <span>
                  €{((cart.subtotal_cents - discountCents + summaryShipping.shippingCents) / 100).toFixed(2)}
                </span>
              </div>
            </div>
            <div className="mt-6 pt-4 border-t border-white/10">
              <div className="flex items-center gap-2 text-xs muted">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0110 0v4" />
                </svg>
                <span>Secure checkout powered by Stripe</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
