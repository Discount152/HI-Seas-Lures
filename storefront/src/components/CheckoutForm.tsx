"use client";

import { useState, useEffect, type FormEvent } from "react";
import {
  useStripe,
  useElements,
  PaymentElement,
} from "@stripe/react-stripe-js";
import {
  initPaymentIntent,
  updatePaymentIntent,
  createOrder,
  estimateShipping,
} from "@/lib/api";
import type { CartData, ProfileData } from "@/lib/api";
import { buttonClasses } from "@/components/ui";

const INPUT =
  "w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200";

const CARD =
  "rounded-[var(--radius-card)] border border-slate-200/70 bg-white shadow-[var(--shadow-soft)]";

type Props = {
  cart: CartData;
  profile: ProfileData | null;
  onSummaryChange?: (shippingCents: number, shippingFormatted: string) => void;
};

export default function CheckoutForm({ cart, profile, onSummaryChange }: Props) {
  const stripe = useStripe();
  const elements = useElements();

  const [email, setEmail] = useState(profile?.email ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [fullName, setFullName] = useState(profile?.shipping_name ?? "");
  const [address, setAddress] = useState(profile?.shipping_street ?? "");
  const [city, setCity] = useState(profile?.shipping_city ?? "");
  const [postcode, setPostcode] = useState(profile?.shipping_postcode ?? "");
  const [shippingCents, setShippingCents] = useState(0);
  const [shippingFormatted, setShippingFormatted] = useState("");
  const [discountCents, setDiscountCents] = useState(0);
  const [isMember, setIsMember] = useState(false);
  const [paymentReady, setPaymentReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const subtotalCents = cart.subtotal_cents;
  const totalCents = subtotalCents - discountCents + shippingCents;

  useEffect(() => {
    onSummaryChange?.(shippingCents, shippingFormatted);
  }, [onSummaryChange, shippingCents, shippingFormatted]);

  useEffect(() => {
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
  }, [postcode]);

  async function handlePostcodeBlur() {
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
      await createOrder({
        email,
        phone,
        shipping_name: fullName,
        shipping_street: address,
        shipping_city: city,
        postcode,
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
      <section className={`${CARD} p-6`}>
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Contact Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="email" className="block text-sm text-slate-500 mb-2">Email address</label>
            <input type="email" id="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="your@email.com" className={INPUT} />
          </div>
          <div>
            <label htmlFor="phone" className="block text-sm text-slate-500 mb-2">Phone number</label>
            <input type="tel" id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="+31 6 12345678" className={INPUT} />
          </div>
        </div>
      </section>

      {/* Shipping Address */}
      <section className={`${CARD} p-6`}>
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Shipping Address</h2>
        <div className="space-y-4">
          <div>
            <label htmlFor="fullName" className="block text-sm text-slate-500 mb-2">Full name</label>
            <input type="text" id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required placeholder="Jan de Vries" className={INPUT} />
          </div>
          <div>
            <label htmlFor="address" className="block text-sm text-slate-500 mb-2">Street address</label>
            <input type="text" id="address" value={address} onChange={(e) => setAddress(e.target.value)} required placeholder="Hoofdstraat 123" className={INPUT} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="postcode" className="block text-sm text-slate-500 mb-2">Postcode</label>
              <input type="text" id="postcode" value={postcode} onChange={(e) => setPostcode(e.target.value)} onBlur={handlePostcodeBlur} required placeholder="1234 AB" pattern="[1-9][0-9]{3}\s?[A-Za-z]{2}" className={INPUT} />
            </div>
            <div className="col-span-1 md:col-span-2">
              <label htmlFor="city" className="block text-sm text-slate-500 mb-2">City</label>
              <input type="text" id="city" value={city} onChange={(e) => setCity(e.target.value)} required placeholder="Amsterdam" className={INPUT} />
            </div>
          </div>
          <div>
            <label htmlFor="country" className="block text-sm text-slate-500 mb-2">Country</label>
            <select id="country" className={INPUT}>
              <option value="NL">Netherlands</option>
            </select>
          </div>
        </div>
      </section>

      {/* Payment */}
      <section className={`${CARD} p-6`}>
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
        <div className="mt-4 pt-4 border-t border-slate-200">
          <p className="text-xs text-slate-500 mb-2">We accept:</p>
          <div className="flex flex-wrap gap-2">
            {["iDEAL", "Credit Card", "Google Pay", "Apple Pay", "PayPal", "Klarna"].map((m) => (
              <span key={m} className="px-2 py-1 bg-slate-100 rounded text-xs text-slate-600">{m}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Order Summary (mobile) */}
      <div className={`lg:hidden ${CARD} p-6`}>
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Order Summary</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Subtotal ({cart.item_count} items)</span>
            <span className="text-slate-900">{cart.subtotal_formatted}</span>
          </div>
          {isMember && discountCents > 0 && (
            <div className="flex justify-between text-emerald-600">
              <span>Member discount (10%)</span>
              <span>-&euro;{(discountCents / 100).toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-slate-500">Shipping</span>
            <span className={shippingCents > 0 ? "text-slate-900" : "text-slate-400"}>{shippingFormatted || "\u2014"}</span>
          </div>
          <div className="flex justify-between font-semibold text-lg pt-2 border-t border-slate-200 text-slate-900">
            <span>Total</span>
            <span>&euro;{(totalCents / 100).toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={submitting || !paymentReady}
        className={buttonClasses({ variant: "primary", size: "md", className: "w-full py-4 text-lg" })}
      >
        {submitting ? (
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mx-auto" />
        ) : (
          "Place Order"
        )}
      </button>
    </form>
  );
}
