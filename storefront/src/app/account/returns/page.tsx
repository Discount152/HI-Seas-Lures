"use client";

import { useEffect, useState, type FormEvent } from "react";
import { fetchReturns, fetchOrders, createReturn } from "@/lib/api";
import type { ReturnSummary, OrderSummary } from "@/lib/api";
import AccountShell from "@/components/account/AccountShell";
import AccountPanel from "@/components/account/AccountPanel";
import { useAccountGate } from "@/components/account/useAccountGate";
import { useAccountProfile } from "@/components/account/useAccountProfile";
import { buttonClasses } from "@/components/ui";

const INPUT_CLASS =
  "w-full rounded-full border border-slate-300 bg-white px-5 py-3 text-sm text-slate-900 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-300/50";

export default function ReturnsPage() {
  const { isAuthenticated, authLoading, user } = useAccountGate();
  const profile = useAccountProfile(isAuthenticated);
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
    if (authLoading || !isAuthenticated) return;
    Promise.all([fetchReturns(), fetchOrders()])
      .then(([returnsRes, ordersRes]) => {
        setReturns(returnsRes.returns);
        setOrders(ordersRes.orders.filter((o) => o.status === "paid"));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAuthenticated, authLoading]);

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

  if (authLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center surface-wash">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
      </div>
    );
  }

  return (
    <AccountShell
      active="returns"
      profile={profile}
      email={user?.email}
      loading={loading}
      blockTitle="Returns"
      blockSubtitle="Request a return or view status."
    >
      {!showForm ? (
        <>
          <div className="mb-4 flex items-center justify-end">
            <button
              type="button"
              onClick={handleStartReturn}
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              Request return
            </button>
          </div>

          {returns.length === 0 ? (
            <AccountPanel title="Your returns">
              <p className="text-sm text-slate-600">You haven&apos;t requested any returns yet.</p>
              <button
                type="button"
                onClick={handleStartReturn}
                className={buttonClasses({ variant: "secondary", size: "md", className: "mt-4" })}
              >
                Request return
              </button>
            </AccountPanel>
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
                      <span className="ml-2 text-sm text-slate-500">Order #{r.order_id}</span>
                    </div>
                    <span className="text-sm font-medium capitalize text-slate-600">{r.status}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{r.reason || "—"}</p>
                  <ul className="mt-2 list-inside list-disc text-sm text-slate-500">
                    {r.items.map((i) => (
                      <li key={i.order_item_id}>
                        {i.product_name} × {i.quantity}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs text-slate-400">
                    Created {new Date(r.created_at).toLocaleDateString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <AccountPanel title="Request a return">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="order" className="mb-2 block text-[13px] font-medium text-slate-500">
                Order
              </label>
              <select
                id="order"
                value={selectedOrderId ?? ""}
                onChange={(e) => handleOrderSelect(Number(e.target.value))}
                className={INPUT_CLASS}
              >
                <option value="">Select an order</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    Order #{o.id} — {o.total_formatted} — {new Date(o.created_at).toLocaleDateString()}
                  </option>
                ))}
              </select>
            </div>

            {selectedOrder ? (
              <>
                <div>
                  <p className="mb-2 block text-[13px] font-medium text-slate-500">Items to return</p>
                  <div className="space-y-2">
                    {selectedOrder.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-slate-200/70 p-3"
                      >
                        <span className="text-slate-900">
                          {item.product_name} × {item.quantity}
                        </span>
                        <div className="flex items-center gap-2">
                          <label htmlFor={`qty-${item.id}`} className="text-sm text-slate-600">
                            Qty:
                          </label>
                          <input
                            id={`qty-${item.id}`}
                            type="number"
                            min={0}
                            max={item.quantity}
                            value={itemQuantities[item.id] ?? 0}
                            onChange={(e) =>
                              setItemQuantities((prev) => ({
                                ...prev,
                                [item.id]: Math.max(
                                  0,
                                  Math.min(item.quantity, parseInt(e.target.value, 10) || 0)
                                ),
                              }))
                            }
                            className="w-16 rounded-full border border-slate-300 px-2 py-1 text-center text-slate-900"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="reason" className="mb-2 block text-[13px] font-medium text-slate-500">
                    Reason (optional)
                  </label>
                  <textarea
                    id="reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={3}
                    className="w-full rounded-[var(--radius-lg)] border border-slate-300 px-4 py-3 text-sm text-slate-900"
                  />
                </div>
              </>
            ) : null}

            {error ? <p className="text-sm text-red-600">{error}</p> : null}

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
        </AccountPanel>
      )}
    </AccountShell>
  );
}
