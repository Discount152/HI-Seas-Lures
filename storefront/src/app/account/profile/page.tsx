"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { fetchProfile, updateProfile, fetchOrders } from "@/lib/api";
import type { ProfileData, OrderSummary } from "@/lib/api";
import { buttonClasses, Container } from "@/components/ui";
import { backofficeBaseUrl } from "@/lib/django";

const INPUT =
  "w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200";

const CARD =
  "rounded-[var(--radius-card)] border border-slate-200/70 bg-white shadow-[var(--shadow-soft)]";

export default function ProfilePage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading, user } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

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
        <Container className="py-20">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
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
      <p className="text-slate-500 text-sm mb-8">Signed in as {user?.email}</p>

      {user?.is_superuser && (
        <div className="mb-8 p-4 rounded-2xl bg-white/5 border border-white/10">
          <a
            href={backofficeDashboardUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-3 bg-white text-black rounded-lg font-medium hover:bg-white/90 transition-colors"
          >
            Go to Back Office
          </a>
          <p className="muted text-xs mt-2">Open the staff dashboard to manage orders, products, and settings.</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Profile Form */}
        <div>
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Shipping Information</h2>
          <form onSubmit={handleSubmit} className={`${CARD} p-6 space-y-4`}>
            <div>
              <label className="block text-sm text-slate-500 mb-2">Phone</label>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+31 6 12345678" className={INPUT} />
            </div>
            <div>
              <label className="block text-sm text-slate-500 mb-2">Full Name</label>
              <input type="text" value={shippingName} onChange={(e) => setShippingName(e.target.value)} placeholder="Jan de Vries" className={INPUT} />
            </div>
            <div>
              <label className="block text-sm text-slate-500 mb-2">Street Address</label>
              <input type="text" value={shippingStreet} onChange={(e) => setShippingStreet(e.target.value)} placeholder="Hoofdstraat 123" className={INPUT} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-500 mb-2">Postcode</label>
                <input type="text" value={shippingPostcode} onChange={(e) => setShippingPostcode(e.target.value)} placeholder="1234 AB" className={INPUT} />
              </div>
              <div>
                <label className="block text-sm text-slate-500 mb-2">City</label>
                <input type="text" value={shippingCity} onChange={(e) => setShippingCity(e.target.value)} placeholder="Amsterdam" className={INPUT} />
              </div>
            </div>

            {error && <p className="text-red-600 text-sm">{error}</p>}
            {saved && <p className="text-emerald-600 text-sm">Profile updated successfully!</p>}

            <button type="submit" disabled={saving} className={buttonClasses({ variant: "primary", size: "md", className: "w-full" })}>
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>

        {/* Recent Orders */}
        <div>
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Recent Orders</h2>
          {orders.length === 0 ? (
            <div className={`${CARD} p-6 text-center`}>
              <p className="text-slate-500">No orders yet.</p>
              <Link href="/shop" className="inline-block mt-4 text-sm font-medium text-slate-900 hover:underline">
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <div key={order.id} className={`${CARD} rounded-xl p-4`}>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <span className="text-sm font-medium text-slate-900">Order #{order.id}</span>
                      <p className="text-xs text-slate-500">
                        {new Date(order.created_at).toLocaleDateString("en-GB", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                    <span
                      className={`text-xs px-2 py-1 rounded font-medium ${
                        order.status === "paid"
                          ? "bg-emerald-50 text-emerald-700"
                          : order.status === "failed"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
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
