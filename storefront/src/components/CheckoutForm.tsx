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
  validateAddress,
} from "@/lib/api";
import type { CartData, ProfileData, ShippingOption, AddressSuggestion } from "@/lib/api";
import { COUNTRIES } from "@/data/countries";
import { getAddressFormat } from "@/data/addressFormats";

type Props = {
  cart: CartData;
  profile: ProfileData | null;
  paymentIntentId: string;
  onSummaryChange?: (shippingCents: number, shippingFormatted: string) => void;
  /** From init payment intent; used for mobile order summary */
  discountCents?: number;
  taxCents?: number;
  isMember?: boolean;
};

const INPUT_CLASS =
  "w-full rounded-md border border-slate-200/70 bg-white px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:border-slate-300";

export default function CheckoutForm({ cart, profile, paymentIntentId, onSummaryChange, discountCents: propDiscountCents = 0, taxCents: propTaxCents = 0, isMember: propIsMember = false }: Props) {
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
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState(0);
  const discountCents = propDiscountCents;
  const taxCents = propTaxCents;
  const isMember = propIsMember;
  const [paymentReady, setPaymentReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [addressSuggestion, setAddressSuggestion] = useState<AddressSuggestion | null>(null);
  const [validatingAddress, setValidatingAddress] = useState(false);

  const subtotalCents = cart.subtotal_cents;
  const totalCents = subtotalCents - discountCents + shippingCents;

  const fmt = useMemo(() => getAddressFormat(country), [country]);

  useEffect(() => {
    onSummaryChange?.(shippingCents, shippingFormatted);
  }, [onSummaryChange, shippingCents, shippingFormatted]);

  // Keep shipping amount in sync with selected option
  useEffect(() => {
    if (shippingOptions.length > 0 && selectedOptionIndex < shippingOptions.length) {
      const opt = shippingOptions[selectedOptionIndex];
      setShippingCents(opt.price_cents);
      setShippingFormatted(`€${(opt.price_cents / 100).toFixed(2)}`);
    }
  }, [selectedOptionIndex, shippingOptions]);

  // When user changes selected shipping option and payment is ready, update intent
  useEffect(() => {
    if (!paymentReady || shippingOptions.length === 0 || !country || !paymentIntentId) return;
    const opt = shippingOptions[Math.min(selectedOptionIndex, shippingOptions.length - 1)];
    updatePaymentIntent({
      paymentIntentId,
      postcode: postcode.trim(),
      country,
      shipping_cents: opt.price_cents,
    }).then(() => elements?.fetchUpdates()).catch(() => {});
  }, [selectedOptionIndex]);

  // Reset state field when country changes and new country doesn't use it
  useEffect(() => {
    if (!fmt.showState) setState("");
  }, [fmt.showState]);

  // Debounced shipping options: NL needs postcode (6+ chars); others need country only
  useEffect(() => {
    if (!country) return;
    if (country === "NL" && postcode.trim().length < 6) return;
    const t = setTimeout(() => {
      estimateShipping(postcode.trim(), country)
        .then(async (data) => {
          if (!data.success) return;
          const opts = data.options ?? [];
          setShippingOptions(opts);
          if (opts.length > 0) {
            setSelectedOptionIndex(0);
            setShippingCents(opts[0].price_cents);
            setShippingFormatted(data.shipping_formatted ?? `€${(opts[0].price_cents / 100).toFixed(2)}`);
            if (paymentReady && paymentIntentId) {
              try {
                await updatePaymentIntent({
                  paymentIntentId,
                  postcode: postcode.trim(),
                  country,
                  shipping_cents: opts[0].price_cents,
                });
                if (elements) await elements.fetchUpdates();
              } catch (_) {}
            }
          } else if (data.shipping_cents !== undefined) {
            setShippingCents(data.shipping_cents);
            setShippingFormatted(data.shipping_formatted ?? "");
          }
        })
        .catch((err) => console.error("Error calculating shipping:", err));
    }, 400);
    return () => clearTimeout(t);
  }, [postcode, country]);

  async function handlePostcodeBlur() {
    if (!country || (country === "NL" && (!postcode.trim() || postcode.length < 6))) return;
    try {
      const data = await estimateShipping(postcode.trim(), country);
      if (data.success) {
        const opts = data.options ?? [];
        setShippingOptions(opts);
        if (opts.length > 0) {
          const idx = Math.min(selectedOptionIndex, opts.length - 1);
          setSelectedOptionIndex(idx);
          setShippingCents(opts[idx].price_cents);
          setShippingFormatted(`€${(opts[idx].price_cents / 100).toFixed(2)}`);
        } else if (data.shipping_cents !== undefined) {
          setShippingCents(data.shipping_cents);
          setShippingFormatted(data.shipping_formatted ?? "");
        }
        if (paymentReady && paymentIntentId && (opts.length > 0 || data.shipping_cents !== undefined)) {
          await updatePaymentIntent({
            paymentIntentId,
            postcode: postcode.trim(),
            country,
            shipping_cents: opts.length > 0 ? opts[Math.min(selectedOptionIndex, opts.length - 1)].price_cents : data.shipping_cents,
          });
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
        paymentIntentId,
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
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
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
          {addressSuggestion && (
            <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm font-medium text-amber-800 mb-2">Did you mean this address?</p>
              <p className="text-sm text-amber-700 mb-3">
                {[
                  addressSuggestion.shipping_street,
                  [addressSuggestion.shipping_postcode, addressSuggestion.shipping_city].filter(Boolean).join(" "),
                  addressSuggestion.shipping_country,
                ].filter(Boolean).join(", ")}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (addressSuggestion.shipping_street) setAddress(addressSuggestion.shipping_street);
                    if (addressSuggestion.shipping_city) setCity(addressSuggestion.shipping_city);
                    if (addressSuggestion.shipping_postcode) setPostcode(addressSuggestion.shipping_postcode);
                    if (addressSuggestion.shipping_country) setCountry(addressSuggestion.shipping_country);
                    if (addressSuggestion.shipping_state != null) setState(addressSuggestion.shipping_state ?? "");
                    setAddressSuggestion(null);
                  }}
                  className="text-sm font-medium text-amber-800 underline hover:no-underline"
                >
                  Use this address
                </button>
                <button
                  type="button"
                  onClick={() => setAddressSuggestion(null)}
                  className="text-sm text-amber-700 hover:text-amber-900"
                >
                  Keep current
                </button>
              </div>
            </div>
          )}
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
          <div className="mt-2">
            <button
              type="button"
              onClick={async () => {
                setValidatingAddress(true);
                setAddressSuggestion(null);
                try {
                  const res = await validateAddress({
                    shipping_street: address,
                    shipping_city: city,
                    postcode,
                    country,
                    shipping_state: fmt.showState ? state : undefined,
                  });
                  if (res.suggested) setAddressSuggestion(res.suggested);
                } catch (_) {}
                setValidatingAddress(false);
              }}
              disabled={validatingAddress || !address || !city || !postcode || !country}
              className="text-sm text-slate-600 hover:text-slate-900 underline disabled:opacity-50 disabled:no-underline"
            >
              {validatingAddress ? "Checking…" : "Validate address"}
            </button>
          </div>
          {shippingOptions.length > 1 && (
            <div className="mt-4 pt-4 border-t border-slate-200/70">
              <label className="block text-sm font-medium text-slate-700 mb-2">Shipping method</label>
              <div className="space-y-2">
                {shippingOptions.map((opt, idx) => (
                  <label key={idx} className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="shipping_option"
                      checked={selectedOptionIndex === idx}
                      onChange={() => setSelectedOptionIndex(idx)}
                      className="rounded-full border-slate-300 text-slate-900 focus:ring-slate-400"
                    />
                    <span className="text-slate-800">{opt.label}</span>
                    <span className="ml-auto text-slate-600 font-medium">€{(opt.price_cents / 100).toFixed(2)}</span>
                    {opt.eta_days != null && (
                      <span className="text-slate-500 text-sm">{opt.eta_days} day{opt.eta_days === 1 ? "" : "s"}</span>
                    )}
                  </label>
                ))}
              </div>
            </div>
          )}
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
          {taxCents > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>Tax (VAT)</span>
              <span className="text-slate-900">€{(taxCents / 100).toFixed(2)}</span>
            </div>
          )}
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
