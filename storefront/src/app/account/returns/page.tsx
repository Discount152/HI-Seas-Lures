"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { fetchReturns, fetchOrders, createReturn } from "@/lib/api";
import type { ReturnSummary, OrderSummary } from "@/lib/api";
import PageHeroBand from "@/components/layout/PageHeroBand";
import PageStateWithHero from "@/components/layout/PageStateWithHero";
import { buttonClasses, Container } from "@/components/ui";

const RETURNS_HERO_IMAGE = "/images/shop-hero.png";

export default function ReturnsPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [returns, setReturns] = useState<ReturnSummary[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [itemQuantities, setItemQuantities] = useState<Record<number, number>>({});
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push("/account/login");
      return;
    }
    Promise.all([fetchReturns(), fetchOrders()])
      .then(([returnsRes, ordersRes]) => {
        setReturns(returnsRes.returns);
        setOrders(ordersRes.orders.filter((o) => o.status === "paid"));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAuthenticated, authLoading, router]);

  const selectedOrder = orders.find((o) => o.id === selectedOrderId);

  function handleStartReturn() {
    setShowForm(true);
    setSelectedOrderId(null);
    setItemQuantities({});
    setReason("");
    setError("");
  }

  function handleOrderSelect(orderId: number) {
    setSelectedOrderId(orderId);
    const order = orders.find((o) => o.id === orderId);
    if (order) {
      const qty: Record<number, number> = {};
      order.items.forEach((item) => {
        qty[item.id] = 0;
      });
      setItemQuantities(qty);
    }
    setError("");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedOrderId || !selectedOrder) return;
    const items = Object.entries(itemQuantities)
      .filter(([, q]) => q > 0)
      .map(([orderItemId, quantity]) => ({ order_item_id: Number(orderItemId), quantity }));
    if (items.length === 0) {
      setError("Select at least one item and quantity.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await createReturn({ order_id: selectedOrderId, reason, items });
      const res = await fetchReturns();
      setReturns(res.returns);
      setShowForm(false);
      setSelectedOrderId(null);
      setReason("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit return");
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading || loading) {
    return (
      <PageStateWithHero title="Returns" subtitle="Loading…">
        <div className="flex min-h-[60vh] flex-col items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
        </div>
      </PageStateWithHero>
    );
  }

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Returns"
        subtitle="Request a return or view status"
        imageSrc={RETURNS_HERO_IMAGE}
        imageClassName="object-[center_45%]"
      />
      <Container className="mt-8 md:mt-12 pb-12">
        <nav className="mb-6">
          <Link href="/account/profile" className="text-slate-600 hover:text-slate-900 transition-colors">
            ← Back to profile
          </Link>
        </nav>

        {!showForm ? (
          <>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-slate-900">Your returns</h2>
              <button
                type="button"
                onClick={handleStartReturn}
                className={buttonClasses({ variant: "primary", size: "md" })}
              >
                Request return
              </button>
            </div>

            {returns.length === 0 ? (
              <div className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-8 shadow-[var(--shadow-soft)] text-center text-slate-600">
                <p>You haven&apos;t requested any returns yet.</p>
                <button
                  type="button"
                  onClick={handleStartReturn}
                  className={buttonClasses({ variant: "secondary", size: "md", className: "mt-4" })}
                >
                  Request return
                </button>
              </div>
            ) : (
              <ul className="space-y-4">
                {returns.map((r) => (
                  <li
                    key={r.id}
                    className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-4 shadow-[var(--shadow-soft)]"
                  >
                    <div className="flex flex-wrap justify-between gap-2">
                      <div>
                        <span className="font-medium text-slate-900">RMA {r.rma_number}</span>
                        <span className="ml-2 text-slate-500 text-sm">Order #{r.order_id}</span>
                      </div>
                      <span className="text-sm font-medium capitalize text-slate-600">{r.status}</span>
                    </div>
                    <p className="text-slate-600 text-sm mt-1">{r.reason || "—"}</p>
                    <ul className="text-sm text-slate-500 mt-2 list-disc list-inside">
                      {r.items.map((i) => (
                        <li key={i.order_item_id}>
                          {i.product_name} × {i.quantity}
                        </li>
                      ))}
                    </ul>
                    <p className="text-xs text-slate-400 mt-2">Created {new Date(r.created_at).toLocaleDateString()}</p>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <div className="max-w-2xl rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)]">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Request a return</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="order" className="block text-sm font-medium text-slate-700 mb-2">Order</label>
                <select
                  id="order"
                  value={selectedOrderId ?? ""}
                  onChange={(e) => handleOrderSelect(Number(e.target.value))}
                  className="w-full rounded-md border border-slate-200/70 px-4 py-3 text-slate-900"
                >
                  <option value="">Select an order</option>
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      Order #{o.id} — {o.total_formatted} — {new Date(o.created_at).toLocaleDateString()}
                    </option>
                  ))}
                </select>
              </div>

              {selectedOrder && (
                <>
                  <div>
                    <p className="block text-sm font-medium text-slate-700 mb-2">Items to return</p>
                    <div className="space-y-2">
                      {selectedOrder.items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-4 rounded border border-slate-200/70 p-3">
                          <span className="text-slate-900">{item.product_name} × {item.quantity}</span>
                          <div className="flex items-center gap-2">
                            <label htmlFor={`qty-${item.id}`} className="text-sm text-slate-600">Qty:</label>
                            <input
                              id={`qty-${item.id}`}
                              type="number"
                              min={0}
                              max={item.quantity}
                              value={itemQuantities[item.id] ?? 0}
                              onChange={(e) =>
                                setItemQuantities((prev) => ({
                                  ...prev,
                                  [item.id]: Math.max(0, Math.min(item.quantity, parseInt(e.target.value, 10) || 0)),
                                }))
                              }
                              className="w-16 rounded border border-slate-200/70 px-2 py-1 text-center text-slate-900"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="reason" className="block text-sm font-medium text-slate-700 mb-2">Reason (optional)</label>
                    <textarea
                      id="reason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      rows={3}
                      className="w-full rounded-md border border-slate-200/70 px-4 py-3 text-slate-900"
                    />
                  </div>
                </>
              )}

              {error && <p className="text-sm text-red-600">{error}</p>}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className={buttonClasses({ variant: "secondary", size: "md" })}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedOrderId || submitting}
                  className={buttonClasses({ variant: "primary", size: "md" })}
                >
                  {submitting ? "Submitting…" : "Submit return request"}
                </button>
              </div>
            </form>
          </div>
        )}
      </Container>
    </div>
  );
}
