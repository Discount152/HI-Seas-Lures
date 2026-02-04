"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import StatusPill from "@/components/ui/StatusPill";
import { getOrderDetail, type OrderDetailResponse } from "@/lib/metrics";
import { cn } from "@/lib/cn";

export function OrderDetailDrawer({
  orderId,
  isOpen,
  onClose,
}: {
  orderId: number | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [order, setOrder] = useState<OrderDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!isOpen || !orderId) return;

    setIsLoading(true);
    setError(false);
    getOrderDetail(orderId)
      .then(({ status, data }) => {
        if (status === 200 && data) {
          setOrder(data);
        } else {
          setError(true);
        }
      })
      .catch(() => setError(true))
      .finally(() => setIsLoading(false));
  }, [isOpen, orderId]);

  if (!isOpen) return null;

  const formatCents = (cents: number) => `€${(cents / 100).toFixed(2)}`;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} aria-hidden />
      
      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full max-w-2xl bg-white shadow-xl z-50 overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Order #{orderId}</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {isLoading ? (
            <div className="text-center text-gray-500 py-12">Loading…</div>
          ) : error ? (
            <div className="text-center text-red-600 py-12">Failed to load order</div>
          ) : order ? (
            <>
              {/* Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status</span>
                    <StatusPill tone={order.status === "paid" ? "success" : order.status === "pending" ? "warn" : "danger"}>
                      {order.status.toUpperCase()}
                    </StatusPill>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="font-medium">{formatCents(order.subtotal_cents)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Discount</span>
                    <span className="font-medium">{formatCents(order.discount_cents)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Shipping</span>
                    <span className="font-medium">{formatCents(order.shipping_cents)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-gray-200">
                    <span className="font-semibold text-gray-900">Total</span>
                    <span className="font-bold text-lg">{formatCents(order.total_cents)}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Customer */}
              <Card>
                <CardHeader>
                  <CardTitle>Customer</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div>
                    <span className="text-gray-600">Email:</span> <span className="font-medium">{order.email}</span>
                  </div>
                  {order.phone && (
                    <div>
                      <span className="text-gray-600">Phone:</span> <span className="font-medium">{order.phone}</span>
                    </div>
                  )}
                  {order.user_id && (
                    <div>
                      <span className="text-gray-600">User ID:</span> <span className="font-medium">{order.user_id}</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Shipping Address */}
              <Card>
                <CardHeader>
                  <CardTitle>Shipping Address</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm">
                    <div className="font-medium">{order.shipping_name}</div>
                    <div className="text-gray-600">{order.shipping_street}</div>
                    <div className="text-gray-600">
                      {order.shipping_postcode} {order.shipping_city}
                    </div>
                    <div className="text-gray-600">{order.shipping_country}</div>
                  </div>
                </CardContent>
              </Card>

              {/* Items */}
              <Card>
                <CardHeader>
                  <CardTitle>Items ({order.items.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between py-2 border-b border-gray-100 last:border-0">
                        <div>
                          <div className="font-medium">{item.product_name}</div>
                          <div className="text-sm text-gray-600">
                            {item.quantity}x {formatCents(item.unit_price_cents)}
                          </div>
                        </div>
                        <div className="font-medium">{formatCents(item.line_total_cents)}</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Stripe */}
              {order.stripe_payment_intent_id && (
                <Card>
                  <CardHeader>
                    <CardTitle>Payment</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Stripe Payment Intent</span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(order.stripe_payment_intent_id);
                        }}
                        className="text-sm text-indigo-600 hover:text-indigo-700 font-mono"
                      >
                        {order.stripe_payment_intent_id}
                      </button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Timeline */}
              <Card>
                <CardHeader>
                  <CardTitle>Timeline</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div>
                    <span className="text-gray-600">Created:</span>{" "}
                    <span className="font-medium">{new Date(order.created_at).toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Updated:</span>{" "}
                    <span className="font-medium">{new Date(order.updated_at).toLocaleString()}</span>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}
