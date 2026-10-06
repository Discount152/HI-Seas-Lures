"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchSubscriptions, type SubscriptionSummary } from "@/lib/api";
import AccountShell from "@/components/account/AccountShell";
import AccountPanel from "@/components/account/AccountPanel";
import { useAccountGate } from "@/components/account/useAccountGate";
import { useAccountProfile } from "@/components/account/useAccountProfile";

export default function SubscriptionsPage() {
  const { isAuthenticated, authLoading, user } = useAccountGate();
  const profile = useAccountProfile(isAuthenticated);
  const [subscriptions, setSubscriptions] = useState<SubscriptionSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchSubscriptions()
      .then((data) => setSubscriptions(data.subscriptions))
      .catch(() => setSubscriptions([]))
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  if (authLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center surface-wash">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
      </div>
    );
  }

  return (
    <AccountShell
      active="subscriptions"
      profile={profile}
      email={user?.email}
      loading={loading}
      counts={{ subscriptions: subscriptions.length }}
      blockTitle="Subscriptions"
      blockSubtitle="Manage your recurring orders."
    >
      {subscriptions.length === 0 ? (
        <AccountPanel title="Your subscriptions">
          <p className="text-sm text-slate-600">
            You don&apos;t have any subscriptions yet.{" "}
            <Link href="/shop" className="font-semibold text-slate-900 underline hover:no-underline">
              Browse shop
            </Link>
          </p>
        </AccountPanel>
      ) : (
        <ul className="space-y-4">
          {subscriptions.map((sub) => (
            <li
              key={sub.id}
              className="flex items-center justify-between rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-4 shadow-[var(--shadow-soft)]"
            >
              <div>
                <Link href={`/products/${sub.product_slug}`} className="font-medium text-slate-900 hover:underline">
                  {sub.product_name}
                </Link>
                <p className="mt-1 text-sm text-slate-500">
                  Quantity: {sub.quantity} · Status: {sub.status}
                  {sub.current_period_end && (
                    <> · Renews: {new Date(sub.current_period_end).toLocaleDateString()}</>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}
