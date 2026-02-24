"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { fetchSubscriptions, type SubscriptionSummary } from "@/lib/api";
import PageHeroBand from "@/components/layout/PageHeroBand";
import PageStateWithHero from "@/components/layout/PageStateWithHero";
import { Container } from "@/components/ui";

export default function SubscriptionsPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [subscriptions, setSubscriptions] = useState<SubscriptionSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push("/account/login");
      return;
    }
  }, [isAuthenticated, authLoading, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchSubscriptions()
      .then((data) => setSubscriptions(data.subscriptions))
      .catch(() => setSubscriptions([]))
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  if (authLoading) {
    return (
      <PageStateWithHero title="Subscriptions" subtitle="Loading…">
        <div className="flex min-h-[60vh] flex-col items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
        </div>
      </PageStateWithHero>
    );
  }

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Subscriptions"
        subtitle="Manage your recurring orders"
        imageSrc="/images/shop-hero.png"
        imageClassName="object-center"
      />
      <Container className="mt-8 md:mt-12 pb-12">
        <nav className="mb-6">
          <Link href="/account/profile" className="text-slate-600 hover:text-slate-900 transition-colors">
            ← Back to profile
          </Link>
        </nav>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
          </div>
        ) : subscriptions.length === 0 ? (
          <div className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-8 text-center">
            <p className="text-slate-600 mb-4">You don’t have any subscriptions yet.</p>
            <Link href="/shop" className="text-slate-900 font-medium underline hover:no-underline">
              Browse shop
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {subscriptions.map((sub) => (
              <li
                key={sub.id}
                className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-4 flex items-center justify-between"
              >
                <div>
                  <Link href={`/products/${sub.product_slug}`} className="font-medium text-slate-900 hover:underline">
                    {sub.product_name}
                  </Link>
                  <p className="text-sm text-slate-500 mt-1">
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
      </Container>
    </div>
  );
}
