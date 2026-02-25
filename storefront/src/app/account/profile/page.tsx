"use client";

import { useEffect, useState, useMemo, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { fetchProfile, updateProfile, fetchOrders } from "@/lib/api";
import type { ProfileData, OrderSummary } from "@/lib/api";
import { backofficeBaseUrl } from "@/lib/urls";
import { COUNTRIES } from "@/data/countries";
import { getAddressFormat } from "@/data/addressFormats";
import PageHeroBand from "@/components/layout/PageHeroBand";
import PageStateWithHero from "@/components/layout/PageStateWithHero";
import { buttonClasses, Container } from "@/components/ui";

const PROFILE_HERO_IMAGE = "/images/shop-hero.png";
const INPUT_CLASS =
  "w-full rounded-md border border-slate-200/70 bg-white px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:border-slate-300";

export default function ProfilePage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading, user } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  // Form fields
  const [phone, setPhone] = useState("");
  const [shippingName, setShippingName] = useState("");
  const [shippingStreet, setShippingStreet] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingState, setShippingState] = useState("");
  const [shippingPostcode, setShippingPostcode] = useState("");
  const [shippingCountry, setShippingCountry] = useState("");

  const fmt = useMemo(() => getAddressFormat(shippingCountry), [shippingCountry]);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push("/account/login");
      return;
    }

    Promise.all([fetchProfile(), fetchOrders()])
      .then(([profileData, ordersData]) => {
        setProfile(profileData);
        setPhone(profileData.phone);
        setShippingName(profileData.shipping_name);
        setShippingStreet(profileData.shipping_street);
        setShippingCity(profileData.shipping_city);
        setShippingState(profileData.shipping_state ?? "");
        setShippingPostcode(profileData.shipping_postcode);
        setShippingCountry(profileData.shipping_country ?? "");
        setOrders(ordersData.orders);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAuthenticated, authLoading, router]);

  useEffect(() => {
    if (!fmt.showState) setShippingState("");
  }, [fmt.showState]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError("");

    try {
      const updated = await updateProfile({
        phone,
        shipping_name: shippingName,
        shipping_street: shippingStreet,
        shipping_city: shippingCity,
        shipping_state: fmt.showState ? shippingState : "",
        shipping_postcode: shippingPostcode,
        shipping_country: shippingCountry || "",
      });
      setProfile(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || loading) {
    return (
      <PageStateWithHero title="My Profile" subtitle="Loading…">
        <div className="flex min-h-[60vh] flex-col items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
          <p className="mt-3 text-slate-600 text-sm">Loading your profile...</p>
        </div>
      </PageStateWithHero>
    );
  }

  const backofficeDashboardUrl = `${backofficeBaseUrl().replace(/\/$/, "")}/dashboard`;

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="My Profile"
        subtitle="Manage your details and orders"
        imageSrc={PROFILE_HERO_IMAGE}
        imageClassName="object-[center_45%]"
      />
      <Container className="mt-8 md:mt-12 pb-12">
        <div className="max-w-4xl mx-auto">
          <p className="text-slate-600 text-sm mb-8">Signed in as {user?.email}</p>

          {(user?.is_staff || user?.is_superuser) && (
            <div className="mb-8 rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-4 shadow-[var(--shadow-soft)]">
              <a
                href={backofficeDashboardUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses({ variant: "primary", size: "md" })}
              >
                Go to Back Office
              </a>
              <p className="text-slate-600 text-xs mt-2">Open the staff dashboard to manage orders, products, and settings.</p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Shipping Information</h2>
              <form onSubmit={handleSubmit} className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)] space-y-4">
                <div>
                  <label className="block text-sm text-slate-600 mb-2">Phone</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={fmt.phonePlaceholder}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-sm text-slate-600 mb-2">Country</label>
                  <select
                    value={shippingCountry}
                    onChange={(e) => setShippingCountry(e.target.value)}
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
                  <label className="block text-sm text-slate-600 mb-2">Full Name</label>
                  <input
                    type="text"
                    value={shippingName}
                    onChange={(e) => setShippingName(e.target.value)}
                    placeholder={fmt.fullNamePlaceholder}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-600 mb-2">Street Address</label>
                  <input
                    type="text"
                    value={shippingStreet}
                    onChange={(e) => setShippingStreet(e.target.value)}
                    placeholder={fmt.streetPlaceholder}
                    className={INPUT_CLASS}
                  />
                </div>
                <div className={`grid gap-4 ${fmt.showState ? "grid-cols-2 md:grid-cols-4" : "grid-cols-2 md:grid-cols-3"}`}>
                  <div>
                    <label className="block text-sm text-slate-600 mb-2">{fmt.postcodeLabel}</label>
                    <input
                      type="text"
                      value={shippingPostcode}
                      onChange={(e) => setShippingPostcode(e.target.value)}
                      placeholder={fmt.postcodePlaceholder}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className={fmt.showState ? "" : "col-span-1 md:col-span-2"}>
                    <label className="block text-sm text-slate-600 mb-2">{fmt.cityLabel}</label>
                    <input
                      type="text"
                      value={shippingCity}
                      onChange={(e) => setShippingCity(e.target.value)}
                      placeholder={fmt.cityPlaceholder}
                      className={INPUT_CLASS}
                    />
                  </div>
                  {fmt.showState && (
                    <div className="col-span-2 md:col-span-2">
                      <label className="block text-sm text-slate-600 mb-2">{fmt.stateLabel}</label>
                      <input
                        type="text"
                        value={shippingState}
                        onChange={(e) => setShippingState(e.target.value)}
                        placeholder={fmt.statePlaceholder}
                        className={INPUT_CLASS}
                      />
                    </div>
                  )}
                </div>

                {error && <p className="text-red-600 text-sm">{error}</p>}
                {saved && <p className="text-green-600 text-sm">Profile updated successfully!</p>}

                <button
                  type="submit"
                  disabled={saving}
                  className={buttonClasses({ variant: "primary", size: "md", className: "w-full" })}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </form>
            </div>

            <div>
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Recent Orders</h2>
              {orders.length === 0 ? (
                <div className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)] text-center">
                  <p className="text-slate-600">No orders yet.</p>
                  <Link href="/shop" className="inline-block mt-4 text-sm font-medium text-slate-900 hover:underline">
                    Start Shopping
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => (
                    <div key={order.id} className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-4 shadow-[var(--shadow-soft)]">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <span className="text-sm font-medium text-slate-900">Order #{order.id}</span>
                          <p className="text-xs text-slate-600">
                            {new Date(order.created_at).toLocaleDateString("en-GB", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </p>
                        </div>
                        <span
                          className={`text-xs px-2 py-1 rounded ${
                            order.status === "paid"
                              ? "bg-green-100 text-green-700"
                              : order.status === "failed"
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600">
                        {order.items.map((item) => (
                          <span key={item.product_name}>
                            {item.quantity}x {item.product_name}{" "}
                          </span>
                        ))}
                      </div>
                      <div className="text-sm font-medium text-slate-900 mt-2">{order.total_formatted}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
