"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import StatusPill from "@/bo/ui/StatusPill";
import {
  getDashboardRecentOrders,
  getDashboardRecentActivity,
  type DashboardRecentOrderItem,
  type DashboardActivityItem,
} from "@/bo/lib/metrics";
import { useCurrency } from "@/bo/contexts/CurrencyContext";

function formatActivityTime(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  } catch {
    return "";
  }
}

function statusTone(status: string): "success" | "danger" | "neutral" {
  const s = (status || "").toLowerCase();
  if (s === "paid" || s === "delivered" || s === "shipped") return "success";
  if (s === "failed") return "danger";
  return "neutral";
}

export default function DashboardRecentSection() {
  const { formatCents } = useCurrency();
  const router = useRouter();
  const [orders, setOrders] = useState<DashboardRecentOrderItem[]>([]);
  const [activity, setActivity] = useState<DashboardActivityItem[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [activityLoading, setActivityLoading] = useState(true);
  const [ordersSearch, setOrdersSearch] = useState("");
  const [ordersStatusFilter, setOrdersStatusFilter] = useState("");

  useEffect(() => {
    let alive = true;
    getDashboardRecentOrders({ limit: 10 }).then(({ status, data }) => {
      if (!alive) return;
      if (status === 200 && data?.results) setOrders(data.results);
      setOrdersLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    getDashboardRecentActivity({ limit: 15 }).then(({ status, data }) => {
      if (!alive) return;
      if (status === 200 && data?.results) setActivity(data.results);
      setActivityLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const filteredOrders = orders.filter((o) => {
    if (ordersSearch) {
      const q = ordersSearch.toLowerCase();
      if (
        !o.shipping_name?.toLowerCase().includes(q) &&
        !o.email?.toLowerCase().includes(q) &&
        !String(o.id).includes(q) &&
        !(o.first_item_product_name || "").toLowerCase().includes(q)
      )
        return false;
    }
    if (ordersStatusFilter && o.status !== ordersStatusFilter) return false;
    return true;
  });

  return (
    <div className="grid" style={{ marginTop: 16 }}>
      <section className="card col-6 table-card">
        <div className="table-head">
          <div className="t">Recent Orders</div>
          <div className="filters" style={{ gridTemplateColumns: "1fr auto", margin: 0, gap: 8 }}>
            <div className="field">
              <input
                type="text"
                placeholder="Search product, customer…"
                value={ordersSearch}
                onChange={(e) => setOrdersSearch(e.target.value)}
              />
            </div>
            <div className="field">
              <select value={ordersStatusFilter} onChange={(e) => setOrdersStatusFilter(e.target.value)}>
                <option value="">All statuses</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>
        </div>
        <div className="table-scroll">
          {ordersLoading ? (
            <div style={{ padding: 24, color: "var(--muted)" }}>Loading…</div>
          ) : filteredOrders.length === 0 ? (
            <div style={{ padding: 24, color: "var(--muted)", textAlign: "center" }}>No orders found</div>
          ) : (
            <table className="data">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Product</th>
                  <th className="r">Qty</th>
                  <th className="r">Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.slice(0, 10).map((order, idx) => (
                  <tr key={order.id} onClick={() => router.push(`/bo/orders?q=${order.id}`)}>
                    <td className="num">{idx + 1}</td>
                    <td className="id">#{order.id}</td>
                    <td>{order.shipping_name || order.email}</td>
                    <td>{order.first_item_product_name ?? `${order.items_count} items`}</td>
                    <td className="r num">{order.items_count}</td>
                    <td className="r num">{formatCents(order.total_cents)}</td>
                    <td>
                      <StatusPill tone={statusTone(order.status)}>{order.status}</StatusPill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {!ordersLoading && filteredOrders.length > 0 ? (
          <div className="pager">
            <Link href="/bo/orders" className="link-mono">
              See all orders →
            </Link>
          </div>
        ) : null}
      </section>

      <section className="card col-6">
        <div className="card-head">
          <div>
            <div className="card-title">Recent Activity</div>
          </div>
        </div>
        {activityLoading ? (
          <div style={{ color: "var(--muted)" }}>Loading…</div>
        ) : activity.length === 0 ? (
          <div style={{ color: "var(--muted)" }}>No recent activity</div>
        ) : (
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 14 }}>
            {activity.map((item, idx) => (
              <li key={`${item.at}-${idx}`} style={{ display: "flex", gap: 12, fontSize: 13 }}>
                <span style={{ color: "var(--muted-2)", flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>
                  {formatActivityTime(item.at)}
                </span>
                <span style={{ color: "var(--text-body)" }}>{item.description}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
