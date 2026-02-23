"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import StatusPill from "@/components/ui/StatusPill";
import { getCustomerDetail, type CustomerDetailResponse } from "@/lib/metrics";
import { useCurrency } from "@/contexts/CurrencyContext";

export function CustomerDetailDrawer({
  emailKey,
  isOpen,
  onClose,
}: {
  emailKey: string | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  const { formatCents } = useCurrency();
  const [customer, setCustomer] = useState<CustomerDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!isOpen || !emailKey) return;

    queueMicrotask(() => {
      setIsLoading(true);
      setError(false);
    });
    getCustomerDetail(emailKey)
      .then(({ status, data }) => {
        if (status === 200 && data) {
          setCustomer(data);
        } else {
          setError(true);
        }
      })
      .catch(() => setError(true))
      .finally(() => setIsLoading(false));
  }, [isOpen, emailKey]);

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} aria-hidden />
      
      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full max-w-2xl bg-white shadow-xl z-50 overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Customer Details</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {isLoading ? (
            <div className="text-center text-gray-500 py-12">Loading…</div>
          ) : error ? (
            <div className="text-center text-red-600 py-12">Failed to load customer</div>
          ) : customer ? (
            <>
              {/* Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Email</span>
                    <span className="font-medium">{customer.email}</span>
                  </div>
                  {customer.phone && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Phone</span>
                      <span className="font-medium">{customer.phone}</span>
                    </div>
                  )}
                  {customer.user_id && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">User ID</span>
                      <span className="font-medium">#{customer.user_id}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-gray-600">Member</span>
                    <StatusPill tone={customer.is_member ? "success" : "neutral"}>
                      {customer.is_member ? "Yes" : "No"}
                    </StatusPill>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-gray-200">
                    <span className="text-gray-600">Lifetime Orders</span>
                    <span className="font-medium">{customer.lifetime_orders_count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Lifetime Spend</span>
                    <span className="font-bold text-lg">{formatCents(customer.lifetime_spend_cents)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Average Order Value</span>
                    <span className="font-medium">{formatCents(customer.aov_cents)}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Order History */}
              <Card>
                <CardHeader>
                  <CardTitle>Order History ({customer.order_history.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {customer.order_history.length === 0 ? (
                      <div className="text-sm text-gray-500 text-center py-4">No orders</div>
                    ) : (
                      customer.order_history.map((order) => (
                        <div
                          key={order.id}
                          className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">Order #{order.id}</span>
                              <StatusPill
                                tone={
                                  order.status === "paid"
                                    ? "success"
                                    : order.status === "pending"
                                    ? "warn"
                                    : "danger"
                                }
                              >
                                {order.status.toUpperCase()}
                              </StatusPill>
                            </div>
                            <div className="text-sm text-gray-500 mt-1">
                              {new Date(order.created_at).toLocaleDateString()} • {order.shipping_country}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-semibold">{formatCents(order.total_cents)}</div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Shipping Addresses */}
              {customer.shipping_addresses.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Shipping Addresses ({customer.shipping_addresses.length})</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {customer.shipping_addresses.map((addr, idx) => (
                        <div key={`${addr.street}-${addr.postcode}-${idx}`} className="p-3 border border-gray-200 rounded-lg">
                          <div className="font-medium">{addr.name}</div>
                          <div className="text-sm text-gray-600 mt-1">
                            {addr.street}
                            <br />
                            {addr.city} {addr.postcode}
                            <br />
                            {addr.country}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}
