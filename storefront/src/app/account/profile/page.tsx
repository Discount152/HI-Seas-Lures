"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { fetchProfile, updateProfile, fetchOrders } from "@/lib/api";
import type { ProfileData, OrderSummary } from "@/lib/api";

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
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold mb-2">My Profile</h1>
      <p className="muted text-sm mb-8">Signed in as {user?.email}</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Profile Form */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Shipping Information</h2>
          <form onSubmit={handleSubmit} className="card rounded-2xl p-6 space-y-4">
            <div>
              <label className="block text-sm muted mb-2">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+31 6 12345678"
                className="w-full bg-black/30 border border-white/10 rounded px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:border-white/30"
              />
            </div>
            <div>
              <label className="block text-sm muted mb-2">Full Name</label>
              <input
                type="text"
                value={shippingName}
                onChange={(e) => setShippingName(e.target.value)}
                placeholder="Jan de Vries"
                className="w-full bg-black/30 border border-white/10 rounded px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:border-white/30"
              />
            </div>
            <div>
              <label className="block text-sm muted mb-2">Street Address</label>
              <input
                type="text"
                value={shippingStreet}
                onChange={(e) => setShippingStreet(e.target.value)}
                placeholder="Hoofdstraat 123"
                className="w-full bg-black/30 border border-white/10 rounded px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:border-white/30"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm muted mb-2">Postcode</label>
                <input
                  type="text"
                  value={shippingPostcode}
                  onChange={(e) => setShippingPostcode(e.target.value)}
                  placeholder="1234 AB"
                  className="w-full bg-black/30 border border-white/10 rounded px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:border-white/30"
                />
              </div>
              <div>
                <label className="block text-sm muted mb-2">City</label>
                <input
                  type="text"
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  placeholder="Amsterdam"
                  className="w-full bg-black/30 border border-white/10 rounded px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:border-white/30"
                />
              </div>
            </div>

            {error && <p className="text-red-400 text-sm">{error}</p>}
            {saved && <p className="text-green-400 text-sm">Profile updated successfully!</p>}

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 bg-white text-black rounded font-medium hover:bg-white/90 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>

        {/* Recent Orders */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Recent Orders</h2>
          {orders.length === 0 ? (
            <div className="card rounded-2xl p-6 text-center">
              <p className="muted">No orders yet.</p>
              <Link href="/shop" className="inline-block mt-4 text-sm font-medium hover:underline">
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <div key={order.id} className="card rounded-xl p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <span className="text-sm font-medium">Order #{order.id}</span>
                      <p className="text-xs muted">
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
                          ? "bg-green-500/15 text-green-300"
                          : order.status === "failed"
                            ? "bg-red-500/15 text-red-300"
                            : "bg-yellow-500/15 text-yellow-300"
                      }`}
                    >
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </span>
                  </div>
                  <div className="text-xs muted">
                    {order.items.map((item) => (
                      <span key={item.product_name}>
                        {item.quantity}x {item.product_name}{" "}
                      </span>
                    ))}
                  </div>
                  <div className="text-sm font-medium mt-2">{order.total_formatted}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
