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
import { buttonClasses, Container } from "@/components/ui";

const CARD =
  "rounded-[var(--radius-card)] border border-slate-200/70 bg-white shadow-[var(--shadow-soft)]";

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

    const profilePromise = isAuthenticated
      ? fetchProfile().catch(() => null)
      : Promise.resolve(null);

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
      <div className="min-h-screen surface-wash text-slate-900">
        <Container className="py-20">
          <div className="flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">Preparing checkout...</p>
            </div>
          </div>
        </Container>
      </div>
    );
  }

  if (initError) {
    return (
      <div className="min-h-screen surface-wash text-slate-900">
        <Container className="py-12 pb-12">
          <div className="text-center py-12">
            <h1 className="text-2xl font-semibold text-slate-900 mb-4">Checkout Error</h1>
            <p className="text-red-600 mb-6">{initError}</p>
            <Link href="/cart" className={buttonClasses({ variant: "secondary", size: "md" })}>
              Back to Cart
            </Link>
          </div>
        </Container>
      </div>
    );
  }

  if (!cart || !clientSecret || !stripePromise) {
    return null;
  }

  const elementsOptions: any = {
    clientSecret,
    appearance: {
      theme: "stripe" as const,
      variables: {
        colorPrimary: "#0f172a",
        colorBackground: "#ffffff",
        colorText: "#0f172a",
        fontFamily: "var(--font-inter), system-ui, sans-serif",
        borderRadius: "8px",
      },
    },
  };
  if (customerSessionSecret) {
    elementsOptions.customerSessionClientSecret = customerSessionSecret;
  }

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <Container className="py-12 pb-12">
      <nav className="mb-6">
        <Link href="/cart" className="text-slate-500 hover:text-slate-900 transition-colors">
          &larr; Back to cart
        </Link>
      </nav>

      <h1 className="text-2xl font-semibold text-slate-900 mb-8">Checkout</h1>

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
          <div className={`${CARD} rounded-2xl p-6 sticky top-4`}>
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Order Summary</h2>
            <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
              {cart.items.map((item) => (
                <div key={item.id} className="flex gap-3">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-lg bg-slate-100 border border-slate-200/70 flex items-center justify-center overflow-hidden">
                      {item.image_url ? (
                        <img src={djangoMediaUrl(item.image_url)} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-slate-400 text-xs">No img</div>
                      )}
                    </div>
                    <span className="absolute -top-1 -right-1 bg-slate-900 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                    <p className="text-xs text-slate-500">{item.price_formatted} each</p>
                  </div>
                  <div className="text-sm font-medium text-slate-900">{item.line_total_formatted}</div>
                </div>
              ))}
            </div>
            <div className="border-t border-slate-200 pt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Subtotal</span>
                <span className="text-slate-900">{cart.subtotal_formatted}</span>
              </div>
              {isMember && discountCents > 0 && (
                <div className="flex justify-between text-sm text-emerald-600">
                  <span>Member discount (10%)</span>
                  <span>-&euro;{(discountCents / 100).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Shipping</span>
                <span className={summaryShipping.shippingCents > 0 ? "text-slate-900" : "text-slate-400"}>
                  {summaryShipping.shippingFormatted || "\u2014"}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-lg pt-2 border-t border-slate-200 text-slate-900">
                <span>Total</span>
                <span>
                  &euro;{((cart.subtotal_cents - discountCents + summaryShipping.shippingCents) / 100).toFixed(2)}
                </span>
              </div>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-200">
              <div className="flex items-center gap-2 text-xs text-slate-500">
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
      </Container>
    </div>
  );
}
