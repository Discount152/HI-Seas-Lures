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
import { mediaUrl } from "@/lib/urls";
import CheckoutForm from "@/components/CheckoutForm";
import PageHeroBand from "@/components/layout/PageHeroBand";
import PageStateWithHero from "@/components/layout/PageStateWithHero";
import { buttonClasses, Container } from "@/components/ui";

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, loading: cartLoading } = useCart();
  const { isAuthenticated } = useAuth();
  const [clientSecret, setClientSecret] = useState("");
  const [customerSessionSecret, setCustomerSessionSecret] = useState<string | undefined>();
  const [discountCents, setDiscountCents] = useState(0);
  const [taxCents, setTaxCents] = useState(0);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [isMember, setIsMember] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [paymentIntentId, setPaymentIntentId] = useState("");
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
        setPaymentIntentId(paymentData.paymentIntentId);
        setCustomerSessionSecret(paymentData.customerSessionClientSecret);
        setDiscountCents(paymentData.discountCents);
        setTaxCents(paymentData.taxCents ?? 0);
        setAppliedCouponCode(paymentData.appliedCouponCode ?? null);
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
      <PageStateWithHero title="Checkout" subtitle="Preparing your order…">
        <div className="flex min-h-[60vh] flex-col items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
          <p className="mt-3 text-slate-600 text-sm">Preparing checkout...</p>
        </div>
      </PageStateWithHero>
    );
  }

  if (initError) {
    return (
      <PageStateWithHero title="Checkout">
        <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
          <h2 className="text-2xl font-semibold text-slate-900 mb-2">Something went wrong</h2>
          <p className="text-red-600 mb-6 max-w-md">{initError}</p>
          <Link href="/cart" className={buttonClasses({ variant: "secondary", size: "md" })}>
            Back to Cart
          </Link>
        </div>
      </PageStateWithHero>
    );
  }

  // Never render null: show fallback so nav/footer don't overlap. clientSecret or Stripe may be missing.
  if (!cart || !clientSecret || !stripePromise) {
    return (
      <PageStateWithHero title="Checkout" subtitle="Preparing your order…">
        <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900 mx-auto" />
          <p className="mt-3 text-slate-600 text-sm">Setting up secure checkout...</p>
          {!stripePromise && (
            <p className="mt-2 text-amber-600 text-sm max-w-md">Stripe is not configured. Add NEXT_PUBLIC_STRIPE_PUBLIC_KEY to enable checkout.</p>
          )}
          <Link href="/cart" className={buttonClasses({ variant: "secondary", size: "md", className: "mt-6" })}>
            Back to Cart
          </Link>
        </div>
      </PageStateWithHero>
    );
  }

  const elementsOptions: {
    clientSecret: string;
    appearance: { theme: "stripe"; variables: { colorPrimary: string; borderRadius: string } };
    customerSessionClientSecret?: string;
  } = {
    clientSecret,
    appearance: {
      theme: "stripe",
      variables: { colorPrimary: "#0f172a", borderRadius: "8px" },
    },
  };
  if (customerSessionSecret) {
    elementsOptions.customerSessionClientSecret = customerSessionSecret;
  }

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Checkout"
        subtitle="Complete your order securely"
        slot="shop_hero"
        imageClassName="object-[center_45%]"
      />
      <Container className="mt-8 md:mt-12 pb-12">
        <nav className="mb-6">
          <Link href="/cart" className="text-slate-600 hover:text-slate-900 transition-colors">
            ← Back to cart
          </Link>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Elements stripe={stripePromise} options={elementsOptions}>
              <CheckoutForm
                cart={cart}
                profile={profile}
                paymentIntentId={paymentIntentId}
                onSummaryChange={(shippingCents, shippingFormatted) =>
                  setSummaryShipping({ shippingCents, shippingFormatted })
                }
                discountCents={discountCents}
                taxCents={taxCents}
                isMember={isMember}
              />
            </Elements>
          </div>

          <div className="hidden lg:block lg:col-span-1">
            <div className="sticky top-4 rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)]">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Order Summary</h2>
              <div className="mb-4 max-h-64 space-y-3 overflow-y-auto">
                {cart.items.map((item) => (
                  <div key={item.id} className="flex gap-3">
                    <div className="relative">
                      <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg border border-slate-200/70 bg-slate-50">
                        {item.image_url ? (
                          <img
                            src={mediaUrl(item.image_url)}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-xs text-slate-400">No img</span>
                        )}
                      </div>
                      <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                        {item.quantity}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-600">{item.price_formatted} each</p>
                    </div>
                    <div className="text-sm font-medium text-slate-900">{item.line_total_formatted}</div>
                  </div>
                ))}
              </div>
              <div className="space-y-2 border-t border-slate-200/70 pt-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Subtotal</span>
                  <span className="text-slate-900">{cart.subtotal_formatted}</span>
                </div>
                {(discountCents > 0) && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>{appliedCouponCode ? `Promo (${appliedCouponCode})` : "Member discount (10%)"}</span>
                    <span>-€{(discountCents / 100).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Shipping</span>
                  <span className={summaryShipping.shippingCents > 0 ? "text-slate-900" : "text-slate-500"}>
                    {summaryShipping.shippingFormatted || "—"}
                  </span>
                </div>
                {taxCents > 0 && (
                  <div className="flex justify-between text-sm text-slate-600">
                    <span>Tax (VAT)</span>
                    <span className="text-slate-900">€{(taxCents / 100).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200/70 pt-2 text-lg font-semibold text-slate-900">
                  <span>Total</span>
                  <span>
                    €{((cart.subtotal_cents - discountCents + summaryShipping.shippingCents) / 100).toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="mt-6 flex items-center gap-2 border-t border-slate-200/70 pt-4 text-xs text-slate-600">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0110 0v4" />
                </svg>
                <span>Secure checkout powered by Stripe</span>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
