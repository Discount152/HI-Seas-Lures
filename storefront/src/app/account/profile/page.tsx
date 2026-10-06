"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  fetchProfile,
  updateProfile,
  fetchOrders,
  fetchStaffTicket,
  fetchNotifications,
  markNotificationRead,
} from "@/lib/api";
import type { ProfileData, OrderSummary, Notification } from "@/lib/api";
import { COUNTRIES } from "@/data/countries";
import { getAddressFormat } from "@/data/addressFormats";
import { useCurrency } from "@/contexts/CurrencyContext";
import AccountShell from "@/components/account/AccountShell";
import AccountPanel from "@/components/account/AccountPanel";
import OrderRow from "@/components/account/OrderRow";
import { useAccountGate } from "@/components/account/useAccountGate";
import { formatShippingAddress, hasShippingAddress } from "@/components/account/utils";
import { buttonClasses } from "@/components/ui";

const INPUT_CLASS =
  "w-full rounded-full border border-slate-300 bg-white px-5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-300/50";

export default function ProfilePage() {
  const { isAuthenticated, authLoading, user } = useAccountGate();
  const currencyCtx = useCurrency();
  const currency = currencyCtx?.currency ?? "EUR";
  const multiCurrencyEnabled = currencyCtx?.multiCurrencyEnabled ?? false;
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [editingAddress, setEditingAddress] = useState(false);

  const [phone, setPhone] = useState("");
  const [shippingName, setShippingName] = useState("");
  const [shippingStreet, setShippingStreet] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingState, setShippingState] = useState("");
  const [shippingPostcode, setShippingPostcode] = useState("");
  const [shippingCountry, setShippingCountry] = useState("");

  const fmt = useMemo(() => getAddressFormat(shippingCountry), [shippingCountry]);
  const addressLines = useMemo(() => formatShippingAddress(profile), [profile]);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;

    Promise.all([fetchProfile(), fetchOrders(), fetchNotifications()])
      .then(([profileData, ordersData, notifData]) => {
        setProfile(profileData);
        setPhone(profileData.phone);
        setShippingName(profileData.shipping_name);
        setShippingStreet(profileData.shipping_street);
        setShippingCity(profileData.shipping_city);
        setShippingState(profileData.shipping_state ?? "");
        setShippingPostcode(profileData.shipping_postcode);
        setShippingCountry(profileData.shipping_country ?? "");
        setOrders(ordersData.orders);
        setNotifications(notifData.notifications ?? []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAuthenticated, authLoading]);

  useEffect(() => {
    if (!fmt.showState) setShippingState("");
  }, [fmt.showState]);

  async function persistProfile(e?: FormEvent) {
    e?.preventDefault();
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
      setEditingAddress(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSaving(false);
    }
  }

  async function handleGoToBackOffice() {
    const ticket = await fetchStaffTicket();
    const url = ticket
      ? `/bo/auto-login?ticket=${encodeURIComponent(ticket)}`
      : "/bo/dashboard";
    window.open(url, "_blank", "noopener,noreferrer");
  }

  if (authLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center surface-wash">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
      </div>
    );
  }

  const unread = notifications.filter((n) => !n.read_at);

  return (
    <AccountShell
      active="profile"
      profile={profile}
      email={user?.email}
      loading={loading}
      counts={{ orders: orders.length }}
      blockTitle="Profile"
      blockSubtitle="Manage your contact details, saved addresses, and payment methods."
    >
      {unread.length > 0 ? (
        <div className="rounded-[var(--radius-card)] border border-amber-200/70 bg-amber-50/50 p-4 shadow-[var(--shadow-soft)]">
          <h3 className="mb-3 text-base font-semibold text-slate-900">Notifications</h3>
          <ul className="space-y-2">
            {unread.map((n) => (
              <li
                key={n.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-amber-200/70 bg-white px-4 py-3"
              >
                <p className="text-sm text-slate-700">{n.message}</p>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await markNotificationRead(n.id);
                      setNotifications((prev) =>
                        prev.map((x) =>
                          x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x
                        )
                      );
                    } catch {
                      /* ignore */
                    }
                  }}
                  className="text-xs text-slate-500 underline hover:text-slate-700"
                >
                  Dismiss
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {(user?.is_staff || user?.is_superuser) && (
        <AccountPanel title="Staff access">
          <p className="mb-4 text-sm text-slate-600">
            Open the staff dashboard to manage orders, products, and settings.
          </p>
          <button
            type="button"
            onClick={handleGoToBackOffice}
            className={buttonClasses({ variant: "primary", size: "md" })}
          >
            Go to Back Office
          </button>
        </AccountPanel>
      )}

      <AccountPanel title="Contact details">
        <form onSubmit={persistProfile} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-[13px] font-medium text-slate-500">Full name</label>
            <input
              type="text"
              value={shippingName}
              onChange={(e) => setShippingName(e.target.value)}
              className={INPUT_CLASS}
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="mb-2 block text-[13px] font-medium text-slate-500">Email</label>
            <input
              type="email"
              value={profile?.email ?? user?.email ?? ""}
              readOnly
              className={`${INPUT_CLASS} bg-slate-50 text-slate-500`}
            />
          </div>
          <div>
            <label className="mb-2 block text-[13px] font-medium text-slate-500">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={fmt.phonePlaceholder}
              className={INPUT_CLASS}
            />
          </div>
          {multiCurrencyEnabled ? (
            <div>
              <label className="mb-2 block text-[13px] font-medium text-slate-500">
                Preferred currency
              </label>
              <input type="text" value={currency} readOnly className={`${INPUT_CLASS} bg-slate-50 text-slate-500`} />
            </div>
          ) : null}

          {error ? <p className="sm:col-span-2 text-sm text-red-600">{error}</p> : null}
          {saved ? <p className="sm:col-span-2 text-sm text-green-600">Profile updated successfully.</p> : null}

          <div className="sm:col-span-2 mt-1 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </AccountPanel>

      <AccountPanel id="addresses" title="Saved addresses">
        {!editingAddress && hasShippingAddress(profile) ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="relative rounded-[var(--radius-lg)] border border-slate-200/70 p-4">
              <span className="absolute right-4 top-4 rounded-full border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                Default
              </span>
              <div className="text-sm font-semibold text-slate-900">Home</div>
              <div className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
                {addressLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </div>
              <div className="mt-3.5 flex gap-4">
                <button
                  type="button"
                  onClick={() => setEditingAddress(true)}
                  className="text-[13px] font-semibold text-slate-900 hover:text-slate-600"
                >
                  Edit
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {!editingAddress && !hasShippingAddress(profile) ? (
          <button
            type="button"
            onClick={() => setEditingAddress(true)}
            className="flex min-h-[118px] w-full flex-col items-center justify-center gap-1.5 rounded-[var(--radius-lg)] border border-dashed border-slate-300 text-[13.5px] font-semibold text-slate-900 hover:bg-slate-900/[0.02]"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[22px] w-[22px] text-slate-400">
              <path d="M12 5v14M5 12h14" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Add address
          </button>
        ) : null}

        {editingAddress ? (
          <form onSubmit={persistProfile} className="space-y-4">
            <div>
              <label className="mb-2 block text-[13px] font-medium text-slate-500">Country</label>
              <select
                value={shippingCountry}
                onChange={(e) => setShippingCountry(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Select your country</option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-[13px] font-medium text-slate-500">Street address</label>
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
                <label className="mb-2 block text-[13px] font-medium text-slate-500">{fmt.postcodeLabel}</label>
                <input
                  type="text"
                  value={shippingPostcode}
                  onChange={(e) => setShippingPostcode(e.target.value)}
                  placeholder={fmt.postcodePlaceholder}
                  className={INPUT_CLASS}
                />
              </div>
              <div className={fmt.showState ? "" : "md:col-span-2"}>
                <label className="mb-2 block text-[13px] font-medium text-slate-500">{fmt.cityLabel}</label>
                <input
                  type="text"
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  placeholder={fmt.cityPlaceholder}
                  className={INPUT_CLASS}
                />
              </div>
              {fmt.showState ? (
                <div className="col-span-2">
                  <label className="mb-2 block text-[13px] font-medium text-slate-500">{fmt.stateLabel}</label>
                  <input
                    type="text"
                    value={shippingState}
                    onChange={(e) => setShippingState(e.target.value)}
                    placeholder={fmt.statePlaceholder}
                    className={INPUT_CLASS}
                  />
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className={buttonClasses({ variant: "primary", size: "md" })}
              >
                {saving ? "Saving…" : hasShippingAddress(profile) ? "Save address" : "Add address"}
              </button>
              {editingAddress ? (
                <button
                  type="button"
                  onClick={() => setEditingAddress(false)}
                  className={buttonClasses({ variant: "secondary", size: "md" })}
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        ) : null}
      </AccountPanel>

      <AccountPanel id="payment" title="Payment methods">
        <p className="text-sm leading-relaxed text-slate-600">
          Cards are entered securely at checkout through Stripe. We don&apos;t store payment details on
          your profile — use the same email at checkout and your receipt will match this account.
        </p>
      </AccountPanel>

      <AccountPanel id="recent-orders" title="Recent orders">
        {orders.length === 0 ? (
          <div className="py-4 text-center">
            <p className="text-sm text-slate-600">No orders yet.</p>
            <Link href="/shop" className="mt-4 inline-block text-sm font-semibold text-slate-900 hover:underline">
              Start shopping
            </Link>
          </div>
        ) : (
          <>
            {orders.slice(0, 5).map((order, index) => (
              <OrderRow key={order.id} order={order} first={index === 0} />
            ))}
          </>
        )}
      </AccountPanel>
    </AccountShell>
  );
}
