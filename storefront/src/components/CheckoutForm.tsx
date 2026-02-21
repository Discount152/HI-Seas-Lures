"use client";

import { useState, useEffect, useMemo, type FormEvent } from "react";
import {
  useStripe,
  useElements,
  PaymentElement,
} from "@stripe/react-stripe-js";
import {
  updatePaymentIntent,
  createOrder,
  estimateShipping,
} from "@/lib/api";
import type { CartData, ProfileData } from "@/lib/api";
import { COUNTRIES } from "@/data/countries";
import { getAddressFormat } from "@/data/addressFormats";

type Props = {
  cart: CartData;
  profile: ProfileData | null;
  onSummaryChange?: (shippingCents: number, shippingFormatted: string) => void;
  /** From init payment intent; used for mobile order summary */
  discountCents?: number;
  isMember?: boolean;
};

const INPUT_CLASS =
  "w-full rounded-md border border-slate-200/70 bg-white px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:border-slate-300";

export default function CheckoutForm({ cart, profile, onSummaryChange, discountCents: propDiscountCents = 0, isMember: propIsMember = false }: Props) {
  const stripe = useStripe();
  const elements = useElements();

  const [email, setEmail] = useState(profile?.email ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [fullName, setFullName] = useState(profile?.shipping_name ?? "");
  const [address, setAddress] = useState(profile?.shipping_street ?? "");
  const [city, setCity] = useState(profile?.shipping_city ?? "");
  const [postcode, setPostcode] = useState(profile?.shipping_postcode ?? "");
  const [country, setCountry] = useState(profile?.shipping_country ?? "");
  const [state, setState] = useState(profile?.shipping_state ?? "");
  const [shippingCents, setShippingCents] = useState(0);
  const [shippingFormatted, setShippingFormatted] = useState("");
  const discountCents = propDiscountCents;
  const isMember = propIsMember;
  const [paymentReady, setPaymentReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const subtotalCents = cart.subtotal_cents;
  const totalCents = subtotalCents - discountCents + shippingCents;

  const fmt = useMemo(() => getAddressFormat(country), [country]);

  useEffect(() => {
    onSummaryChange?.(shippingCents, shippingFormatted);
  }, [onSummaryChange, shippingCents, shippingFormatted]);

  // Reset state field when country changes and new country doesn't use it
  useEffect(() => {
    if (!fmt.showState) setState("");
  }, [fmt.showState]);

  // Debounced real-time shipping estimate (NL only — Dutch PostNL rates)
  useEffect(() => {
    if (country !== "NL") return;
    const pc = postcode.trim();
    if (pc.length < 6) return;
    const t = setTimeout(() => {
      estimateShipping(pc)
        .then((data) => {
          if (data.success && data.shipping_cents !== undefined) {
            setShippingCents(data.shipping_cents);
            setShippingFormatted(data.shipping_formatted!);
          }
        })
        .catch((err) => console.error("Error calculating shipping:", err));
    }, 400);
    return () => clearTimeout(t);
  }, [postcode, country]);

  // Clear live shipping estimate when switching away from NL
  useEffect(() => {
    if (country && country !== "NL") {
      setShippingCents(0);
      setShippingFormatted("");
    }
  }, [country]);

  async function handlePostcodeBlur() {
    if (country !== "NL") return;
    if (!postcode.trim() || postcode.length < 6) return;
    try {
      const data = await estimateShipping(postcode);
      if (data.success && data.shipping_cents !== undefined) {
        setShippingCents(data.shipping_cents);
        setShippingFormatted(data.shipping_formatted!);
        if (paymentReady) {
          await updatePaymentIntent(postcode);
          if (elements) await elements.fetchUpdates();
        }
      }
    } catch (err) {
      console.error("Error calculating shipping:", err);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    setError("");

    try {
      const orderData = await createOrder({
        email,
        phone,
        shipping_name: fullName,
        shipping_street: address,
        shipping_city: city,
        shipping_state: fmt.showState ? state : undefined,
        postcode,
        country,
      });

      const { error: stripeError } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/checkout/success`,
        },
      });

      if (stripeError) {
        setError(stripeError.message ?? "Payment failed");
        setSubmitting(false);
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Contact Information */}
      <section className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)]">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Contact Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="email" className="block text-sm text-slate-600 mb-2">Email address</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="your@email.com"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="phone" className="block text-sm text-slate-600 mb-2">Phone number</label>
            <input
              type="tel"
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              placeholder={fmt.phonePlaceholder}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </section>

      {/* Shipping Address */}
      <section className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)]">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Shipping Address</h2>
        <div className="space-y-4">
          {/* Country — first so format drives other fields */}
          <div>
            <label htmlFor="country" className="block text-sm text-slate-600 mb-2">Country</label>
            <select
              id="country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              required
              className={INPUT_CLASS}
            >
              <option value="">Select Your Country</option>
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="fullName" className="block text-sm text-slate-600 mb-2">Full name</label>
            <input
              type="text"
              id="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              placeholder={fmt.fullNamePlaceholder}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="address" className="block text-sm text-slate-600 mb-2">Street address</label>
            <input
              type="text"
              id="address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
              placeholder={fmt.streetPlaceholder}
              className={INPUT_CLASS}
            />
          </div>

          <div className={`grid gap-4 ${fmt.showState ? "grid-cols-2 md:grid-cols-4" : "grid-cols-2 md:grid-cols-3"}`}>
            <div>
              <label htmlFor="postcode" className="block text-sm text-slate-600 mb-2">{fmt.postcodeLabel}</label>
              <input
                type="text"
                id="postcode"
                value={postcode}
                onChange={(e) => setPostcode(e.target.value)}
                onBlur={handlePostcodeBlur}
                required
                placeholder={fmt.postcodePlaceholder}
                className={INPUT_CLASS}
              />
            </div>
            <div className={fmt.showState ? "" : "col-span-1 md:col-span-2"}>
              <label htmlFor="city" className="block text-sm text-slate-600 mb-2">{fmt.cityLabel}</label>
              <input
                type="text"
                id="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
                placeholder={fmt.cityPlaceholder}
                className={INPUT_CLASS}
              />
            </div>
            {fmt.showState && (
              <div className="col-span-2 md:col-span-2">
                <label htmlFor="state" className="block text-sm text-slate-600 mb-2">{fmt.stateLabel}</label>
                <input
                  type="text"
                  id="state"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  required
                  placeholder={fmt.statePlaceholder}
                  className={INPUT_CLASS}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Payment */}
      <section className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)]">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Payment</h2>
        <p className="text-slate-500 text-sm mb-4">All transactions are secure and encrypted.</p>
        <div className="min-h-[200px] bg-slate-50 rounded-lg p-4 border border-slate-200/70">
          <PaymentElement
            onReady={() => setPaymentReady(true)}
            options={{ layout: "accordion" }}
          />
        </div>
        {error && (
          <p className="mt-3 text-red-600 text-sm">{error}</p>
        )}
        <div className="mt-4 pt-4 border-t border-slate-200/70">
          <p className="text-xs text-slate-500 mb-2">We accept:</p>
          <div className="flex flex-wrap gap-2">
            {["iDEAL", "Credit Card", "Google Pay", "Apple Pay", "PayPal", "Klarna"].map((m) => (
              <span key={m} className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs font-medium">{m}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Order Summary (mobile) */}
      <div className="lg:hidden rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)]">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Order Summary</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Subtotal ({cart.item_count} items)</span>
            <span className="text-slate-900">{cart.subtotal_formatted}</span>
          </div>
          {isMember && discountCents > 0 && (
            <div className="flex justify-between text-green-600">
              <span>Member discount (10%)</span>
              <span>-€{(discountCents / 100).toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-slate-500">Shipping</span>
            <span className={shippingCents > 0 ? "text-slate-900" : "text-slate-500"}>{shippingFormatted || "—"}</span>
          </div>
          <div className="flex justify-between font-semibold text-lg pt-2 border-t border-slate-200/70 text-slate-900">
            <span>Total</span>
            <span>€{(totalCents / 100).toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={submitting || !paymentReady}
        className="w-full py-4 bg-slate-900 text-white rounded-xl font-semibold text-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
      >
        {submitting ? (
          <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mx-auto" />
        ) : (
          "Place Order"
        )}
      </button>
    </form>
  );
}
