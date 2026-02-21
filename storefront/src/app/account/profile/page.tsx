"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { fetchProfile, updateProfile, fetchOrders } from "@/lib/api";
import type { ProfileData, OrderSummary } from "@/lib/api";
import { backofficeBaseUrl } from "@/lib/django";
import { buttonClasses, Container } from "@/components/ui";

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
  const [shippingPostcode, setShippingPostcode] = useState("");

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
        setShippingPostcode(profileData.shipping_postcode);
        setOrders(ordersData.orders);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAuthenticated, authLoading, router]);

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
        shipping_postcode: shippingPostcode,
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
      <div className="min-h-screen surface-wash text-slate-900">
        <Container className="py-20 pb-12">
          <div className="flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
          </div>
        </Container>
      </div>
    );
  }

  const backofficeDashboardUrl = `${backofficeBaseUrl().replace(/\/$/, "")}/dashboard`;

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <Container className="py-12 pb-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-semibold text-slate-900 mb-2">My Profile</h1>
          <p className="text-slate-600 text-sm mb-8">Signed in as {user?.email}</p>

          {user?.is_superuser && (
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
                    placeholder="+31 6 12345678"
                    className="w-full rounded-md border border-slate-200/70 bg-white px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-600 mb-2">Full Name</label>
                  <input
                    type="text"
                    value={shippingName}
                    onChange={(e) => setShippingName(e.target.value)}
                    placeholder="Jan de Vries"
                    className="w-full rounded-md border border-slate-200/70 bg-white px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-600 mb-2">Street Address</label>
                  <input
                    type="text"
                    value={shippingStreet}
                    onChange={(e) => setShippingStreet(e.target.value)}
                    placeholder="Hoofdstraat 123"
                    className="w-full rounded-md border border-slate-200/70 bg-white px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-slate-600 mb-2">Postcode</label>
                    <input
                      type="text"
                      value={shippingPostcode}
                      onChange={(e) => setShippingPostcode(e.target.value)}
                      placeholder="1234 AB"
                      className="w-full rounded-md border border-slate-200/70 bg-white px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-slate-600 mb-2">City</label>
                    <input
                      type="text"
                      value={shippingCity}
                      onChange={(e) => setShippingCity(e.target.value)}
                      placeholder="Amsterdam"
                      className="w-full rounded-md border border-slate-200/70 bg-white px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300"
                    />
                  </div>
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
