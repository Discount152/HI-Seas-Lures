"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useCurrency } from "@/contexts/CurrencyContext";
import { apiBaseUrl } from "@/lib/api";
import { mediaUrl, storefrontBaseUrl } from "@/lib/urls";
import { useWorkersApi, apiGetBlob } from "@/lib/api";
import {
  getOrderDetail,
  getOrderDocuments,
  uploadOrderDocument,
  bulkUpdateOrderStatus,
  type OrderDetailResponse,
  type OrderDocumentItem,
} from "@/lib/metrics";

function DrawerSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {[1, 2, 3].map((i) => (
        <Card key={i}>
          <CardHeader>
            <div className="h-5 w-24 bg-gray-200 rounded" />
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="h-4 bg-gray-100 rounded w-full" />
            <div className="h-4 bg-gray-100 rounded w-3/4" />
            <div className="h-4 bg-gray-100 rounded w-1/2" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function OrderDetailDrawer({
  orderId,
  isOpen,
  onClose,
  onOrderUpdated,
}: {
  orderId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onOrderUpdated?: () => void;
}) {
  const { formatCents } = useCurrency();
  const workersApi = useWorkersApi();
  const [order, setOrder] = useState<OrderDetailResponse | null>(null);
  const [documents, setDocuments] = useState<OrderDocumentItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const fetchOrder = useCallback(() => {
    if (!orderId) return;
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
  }, [orderId]);

  const fetchDocuments = useCallback(() => {
    if (!orderId) return;
    getOrderDocuments(orderId).then(({ status, data }) => {
      if (status === 200 && data) setDocuments(data.results);
    });
  }, [orderId]);

  useEffect(() => {
    if (!isOpen || !orderId) return;
    queueMicrotask(() => fetchOrder());
  }, [isOpen, orderId, fetchOrder]);

  useEffect(() => {
    if (!isOpen || !orderId || !order) return;
    fetchDocuments();
  }, [isOpen, orderId, order, fetchDocuments]);

  // Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  // Focus close button when opened; focus trap
  useEffect(() => {
    if (!isOpen) return;
    closeButtonRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !drawerRef.current) return;
    const el = drawerRef.current;
    const focusables = el.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    el.addEventListener("keydown", handleKeyDown);
    return () => el.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleStatusChange = async (newStatus: "paid" | "pending" | "failed") => {
    if (!orderId || order?.status === newStatus) return;
    setStatusUpdating(true);
    const { status, data } = await bulkUpdateOrderStatus([orderId], newStatus);
    if (status === 200 && data && data.failed === 0) {
      fetchOrder();
      onOrderUpdated?.();
    }
    setStatusUpdating(false);
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/50 z-40"
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={drawerRef}
        className="fixed right-0 top-0 h-full w-full max-w-2xl bg-white shadow-xl z-50 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-drawer-title"
      >
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
          <h2 id="order-drawer-title" className="text-lg font-semibold text-gray-900">
            Order #{orderId}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-600"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {isLoading ? (
            <DrawerSkeleton />
          ) : error ? (
            <div className="text-center py-12 space-y-3">
              <p className="text-red-600">Failed to load order</p>
              <Button variant="secondary" size="sm" onClick={fetchOrder}>
                Retry
              </Button>
            </div>
          ) : order ? (
            <>
              {/* Summary with status change */}
              <Card>
                <CardHeader>
                  <CardTitle>Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Status</span>
                    <div className="flex items-center gap-2">
                      <select
                        value={order.status}
                        onChange={(e) => handleStatusChange(e.target.value as "paid" | "pending" | "failed")}
                        disabled={statusUpdating}
                        className="text-sm border border-gray-300 rounded px-2 py-1 bg-white disabled:opacity-50"
                        aria-label="Order status"
                      >
                        <option value="paid">Paid</option>
                        <option value="pending">Pending</option>
                        <option value="failed">Failed</option>
                      </select>
                      {statusUpdating && <span className="text-xs text-gray-500">Updating…</span>}
                    </div>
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
                  {(order.total_vat_cents ?? 0) > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total VAT</span>
                      <span className="font-medium">{formatCents(order.total_vat_cents)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-gray-200">
                    <span className="font-semibold text-gray-900">Total</span>
                    <span className="font-bold text-lg">{formatCents(order.total_cents)}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Invoice (tax compliance) */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    Invoice
                    {order.simplified_invoice && (
                      <span className="text-xs font-normal px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                        Simplified (&lt;€100)
                      </span>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(order.invoice_number || order.invoice_date || order.customer_vat_id) && (
                    <div className="space-y-2">
                      {order.invoice_number && (
                        <div>
                          <span className="text-gray-600">Invoice number:</span>{" "}
                          <span className="font-medium">{order.invoice_number}</span>
                        </div>
                      )}
                      {order.invoice_date && (
                        <div>
                          <span className="text-gray-600">Invoice date:</span>{" "}
                          <span className="font-medium">{new Date(order.invoice_date).toLocaleDateString()}</span>
                        </div>
                      )}
                      {order.supply_date && (
                        <div>
                          <span className="text-gray-600">Supply date:</span>{" "}
                          <span className="font-medium">{new Date(order.supply_date).toLocaleDateString()}</span>
                        </div>
                      )}
                      {order.customer_vat_id && (
                        <div>
                          <span className="text-gray-600">Customer VAT ID:</span>{" "}
                          <span className="font-medium">{order.customer_vat_id}</span>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    {workersApi ? (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiGetBlob(
                            `/bo/api/orders/${order.id}/ubl.xml`,
                            undefined,
                            "application/xml"
                          );
                          if (!res.ok) return;
                          const blob = await res.blob();
                          const a = document.createElement("a");
                          a.href = URL.createObjectURL(blob);
                          a.download = `invoice-${order.id}.xml`;
                          a.click();
                          URL.revokeObjectURL(a.href);
                        }}
                        className="text-sm text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1 bg-transparent border-none cursor-pointer p-0 font-inherit"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Export UBL (e-invoice XML)
                      </button>
                    ) : (
                      <a
                        href={`${apiBaseUrl()}/bo/api/orders/${order.id}/ubl.xml`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Export UBL (e-invoice XML)
                      </a>
                    )}
                  </div>
                  {documents.length > 0 && (
                    <div>
                      <div className="text-sm font-medium text-gray-700 mb-1">Attached documents</div>
                      <ul className="space-y-1">
                        {documents.map((doc) => (
                          <li key={doc.id}>
                            {doc.file ? (
                              workersApi ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await apiGetBlob(doc.file!);
                                    if (!res.ok) return;
                                    const blob = await res.blob();
                                    const a = document.createElement("a");
                                    a.href = URL.createObjectURL(blob);
                                    a.download = doc.file_name || "document";
                                    a.click();
                                    URL.revokeObjectURL(a.href);
                                  }}
                                  className="text-sm text-indigo-600 hover:text-indigo-800 bg-transparent border-none cursor-pointer p-0 font-inherit text-left"
                                >
                                  {doc.file_name || "Invoice"} — {new Date(doc.uploaded_at).toLocaleDateString()}
                                </button>
                              ) : (
                                <a
                                  href={mediaUrl(doc.file)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm text-indigo-600 hover:text-indigo-800"
                                >
                                  {doc.file_name || "Invoice"} — {new Date(doc.uploaded_at).toLocaleDateString()}
                                </a>
                              )
                            ) : (
                              <span className="text-sm text-gray-500">
                                {doc.file_name || "Invoice"} — {new Date(doc.uploaded_at).toLocaleDateString()}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Attach invoice (PDF)</label>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      className="text-sm text-gray-600 file:mr-2 file:rounded file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-indigo-700"
                      disabled={uploadingDoc}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file || !orderId) return;
                        setUploadingDoc(true);
                        const { status, data } = await uploadOrderDocument(orderId, file, "outgoing_invoice");
                        if (status === 201 && data) {
                          setDocuments((prev) => [data, ...prev]);
                        }
                        setUploadingDoc(false);
                        e.target.value = "";
                      }}
                    />
                    {uploadingDoc && <span className="text-xs text-gray-500 ml-2">Uploading…</span>}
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
                      <div key={item.id} className="flex justify-between items-start py-2 border-b border-gray-100 last:border-0 gap-2">
                        <div className="min-w-0">
                          <div className="font-medium">{item.product_name}</div>
                          <div className="text-sm text-gray-600">
                            {item.quantity}x {formatCents(item.unit_price_cents)}
                            {(item.vat_rate_percent ?? 21) > 0 && (
                              <span className="ml-1 text-gray-500">VAT {item.vat_rate_percent}%</span>
                            )}
                          </div>
                          {item.product_slug && (
                            <a
                              href={`${storefrontBaseUrl()}/products/${item.product_slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 mt-1 text-xs text-indigo-600 hover:text-indigo-800"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              View on storefront
                            </a>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-medium">{formatCents(item.line_total_cents)}</div>
                          {(item.vat_cents ?? 0) > 0 && (
                            <div className="text-xs text-gray-500">VAT {formatCents(item.vat_cents)}</div>
                          )}
                        </div>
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
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(order.stripe_payment_intent_id!);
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
