"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X, ExternalLink } from "lucide-react";
import { Button } from "@/bo/ui/Button";
import { useCurrency } from "@/bo/contexts/CurrencyContext";
import { apiBaseUrl } from "@/bo/lib/api";
import { mediaUrl, storefrontBaseUrl } from "@/bo/lib/urls";
import { useWorkersApi, apiGetBlob } from "@/bo/lib/api";
import {
  getOrderDetail,
  getOrderDocuments,
  uploadOrderDocument,
  bulkUpdateOrderStatus,
  type OrderDetailResponse,
  type OrderDocumentItem,
} from "@/bo/lib/metrics";

function DrawerSkeleton() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {[1, 2, 3].map((i) => (
        <div key={i} className="dsection" style={{ opacity: 0.6 }}>
          <div style={{ height: 12, width: 80, background: "var(--border)", borderRadius: 4, marginBottom: 12 }} />
          <div style={{ height: 10, width: "100%", background: "var(--panel)", borderRadius: 4, marginBottom: 8 }} />
          <div style={{ height: 10, width: "75%", background: "var(--panel)", borderRadius: 4 }} />
        </div>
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
  const statusSelectRef = useRef<HTMLSelectElement>(null);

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

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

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
      <div className="drawer-overlay open" onClick={onClose} aria-hidden />
      <aside
        ref={drawerRef}
        className="drawer open"
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-drawer-title"
      >
        <div className="drawer-head">
          <div>
            <h2 id="order-drawer-title">
              Order <span>#{orderId}</span>
            </h2>
            {order ? (
              <div className="sub">
                Placed {new Date(order.created_at).toLocaleString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </div>
            ) : null}
          </div>
          <button ref={closeButtonRef} type="button" onClick={onClose} className="icon-btn" aria-label="Close">
            <X strokeWidth={2} />
          </button>
        </div>

        <div className="drawer-body">
          {isLoading ? (
            <DrawerSkeleton />
          ) : error ? (
            <div style={{ padding: "32px 0", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <p className="msg-err">Failed to load order</p>
              <Button variant="ghost" size="sm" onClick={fetchOrder}>
                Retry
              </Button>
            </div>
          ) : order ? (
            <>
              <div className="dsection">
                <h3>Summary</h3>
                <div className="drow">
                  <span className="k">Status</span>
                  <span className="v">
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <select
                        ref={statusSelectRef}
                        value={order.status}
                        onChange={(e) => handleStatusChange(e.target.value as "paid" | "pending" | "failed")}
                        disabled={statusUpdating}
                        aria-label="Order status"
                      >
                        <option value="paid">Paid</option>
                        <option value="pending">Pending</option>
                        <option value="failed">Failed</option>
                      </select>
                      {statusUpdating ? <span className="sec-note">Updating…</span> : null}
                    </div>
                  </span>
                </div>
                <div className="drow">
                  <span className="k">Subtotal</span>
                  <span className="v">{formatCents(order.subtotal_cents)}</span>
                </div>
                <div className="drow">
                  <span className="k">Discount</span>
                  <span className="v">{formatCents(order.discount_cents)}</span>
                </div>
                <div className="drow">
                  <span className="k">Shipping</span>
                  <span className="v">{formatCents(order.shipping_cents)}</span>
                </div>
                {(order.total_vat_cents ?? 0) > 0 && (
                  <div className="drow">
                    <span className="k">Tax</span>
                    <span className="v">{formatCents(order.total_vat_cents)}</span>
                  </div>
                )}
                <div className="drow total">
                  <span className="k">Total</span>
                  <span className="v">{formatCents(order.total_cents)}</span>
                </div>
              </div>

              {(order.invoice_number || order.invoice_date || order.customer_vat_id || documents.length > 0) && (
                <div className="dsection">
                  <h3>Invoice</h3>
                  {order.simplified_invoice && (
                    <p className="sec-note" style={{ marginBottom: 10 }}>
                      Simplified invoice (&lt;€100)
                    </p>
                  )}
                  {order.invoice_number && (
                    <div className="drow">
                      <span className="k">Invoice number</span>
                      <span className="v">{order.invoice_number}</span>
                    </div>
                  )}
                  {order.invoice_date && (
                    <div className="drow">
                      <span className="k">Invoice date</span>
                      <span className="v">{new Date(order.invoice_date).toLocaleDateString()}</span>
                    </div>
                  )}
                  {order.supply_date && (
                    <div className="drow">
                      <span className="k">Supply date</span>
                      <span className="v">{new Date(order.supply_date).toLocaleDateString()}</span>
                    </div>
                  )}
                  {order.customer_vat_id && (
                    <div className="drow">
                      <span className="k">Customer VAT ID</span>
                      <span className="v">{order.customer_vat_id}</span>
                    </div>
                  )}
                  <div style={{ marginTop: 10 }}>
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
                        className="btn btn-ghost btn-sm"
                      >
                        <ExternalLink strokeWidth={1.9} />
                        Export invoice (UBL)
                      </button>
                    ) : (
                      <a
                        href={`${apiBaseUrl()}/bo/api/orders/${order.id}/ubl.xml`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-ghost btn-sm"
                      >
                        <ExternalLink strokeWidth={1.9} />
                        Export invoice (UBL)
                      </a>
                    )}
                  </div>
                  {documents.length > 0 && (
                    <div style={{ marginTop: 12 }}>
                      <div className="slot-label">Attached documents</div>
                      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                        {documents.map((doc) => (
                          <li key={doc.id} style={{ marginBottom: 6 }}>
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
                                  className="link-mono"
                                  style={{ background: "none", border: 0, cursor: "pointer", padding: 0, font: "inherit" }}
                                >
                                  {doc.file_name || "Invoice"} — {new Date(doc.uploaded_at).toLocaleDateString()}
                                </button>
                              ) : (
                                <a href={mediaUrl(doc.file)} target="_blank" rel="noopener noreferrer" className="link-mono">
                                  {doc.file_name || "Invoice"} — {new Date(doc.uploaded_at).toLocaleDateString()}
                                </a>
                              )
                            ) : (
                              <span className="sec-note">
                                {doc.file_name || "Invoice"} — {new Date(doc.uploaded_at).toLocaleDateString()}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="dfield" style={{ marginTop: 12 }}>
                    <label>Attach invoice (PDF)</label>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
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
                    {uploadingDoc ? <span className="sec-note">Uploading…</span> : null}
                  </div>
                </div>
              )}

              <div className="dsection">
                <h3>Customer</h3>
                <div className="drow">
                  <span className="k">Name</span>
                  <span className="v">{order.shipping_name || "—"}</span>
                </div>
                <div className="drow">
                  <span className="k">Email</span>
                  <span className="v">{order.email}</span>
                </div>
                {order.phone && (
                  <div className="drow">
                    <span className="k">Phone</span>
                    <span className="v">{order.phone}</span>
                  </div>
                )}
                <div className="drow">
                  <span className="k">Type</span>
                  <span className="v">{order.user_id ? "Registered" : "Guest"}</span>
                </div>
              </div>

              <div className="dsection">
                <h3>Shipping address</h3>
                <div className="addr">
                  <div className="nm">{order.shipping_name}</div>
                  {order.shipping_street ? <div className="ln">{order.shipping_street}</div> : null}
                  <div className="ln">
                    {order.shipping_postcode} {order.shipping_city}
                  </div>
                  <div className="ln">{order.shipping_country}</div>
                </div>
              </div>

              <div className="dsection">
                <h3>Items ({order.items.length})</h3>
                {order.items.map((item) => (
                  <div key={item.id} className="ditem">
                    <div>
                      <div className="nm">{item.product_name}</div>
                      <div className="meta">
                        {item.quantity} × {formatCents(item.unit_price_cents)}
                        {(item.vat_rate_percent ?? 21) > 0 && <> · VAT {item.vat_rate_percent}%</>}
                      </div>
                      {item.product_slug && (
                        <a
                          href={`${storefrontBaseUrl()}/products/${item.product_slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-mono"
                          style={{ display: "inline-flex", alignItems: "center", gap: 4, marginTop: 4 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <ExternalLink strokeWidth={1.9} />
                          View on storefront
                        </a>
                      )}
                    </div>
                    <div className="lt">{formatCents(item.line_total_cents)}</div>
                  </div>
                ))}
              </div>

              {order.stripe_payment_intent_id && (
                <div className="dsection">
                  <h3>Payment</h3>
                  <div className="drow">
                    <span className="k">Payment intent</span>
                    <span className="v">
                      <button
                        type="button"
                        onClick={() => navigator.clipboard.writeText(order.stripe_payment_intent_id!)}
                        className="cell-mono"
                        style={{ background: "none", border: 0, cursor: "pointer", padding: 0, font: "inherit" }}
                      >
                        {order.stripe_payment_intent_id}
                      </button>
                    </span>
                  </div>
                </div>
              )}

              <div className="dsection">
                <h3>Timeline</h3>
                <div className="drow">
                  <span className="k">Created</span>
                  <span className="v">{new Date(order.created_at).toLocaleString()}</span>
                </div>
                <div className="drow">
                  <span className="k">Updated</span>
                  <span className="v">{new Date(order.updated_at).toLocaleString()}</span>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                {workersApi ? (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ flex: 1 }}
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
                  >
                    Export invoice (UBL)
                  </button>
                ) : (
                  <a
                    href={`${apiBaseUrl()}/bo/api/orders/${order.id}/ubl.xml`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-ghost"
                    style={{ flex: 1, justifyContent: "center" }}
                  >
                    Export invoice (UBL)
                  </a>
                )}
                <Button variant="primary" style={{ flex: 1 }} onClick={() => statusSelectRef.current?.focus()}>
                  Update status
                </Button>
              </div>
            </>
          ) : null}
        </div>
      </aside>
    </>
  );
}
