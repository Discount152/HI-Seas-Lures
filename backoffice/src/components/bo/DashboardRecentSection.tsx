"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { DataTable, TBody, THead, TD, TH, TR } from "@/components/ui/Table";
import StatusPill from "@/components/ui/StatusPill";
import {
  getDashboardRecentOrders,
  getDashboardRecentActivity,
  type DashboardRecentOrderItem,
  type DashboardActivityItem,
} from "@/lib/metrics";
import { useCurrency } from "@/contexts/CurrencyContext";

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
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    getDashboardRecentActivity({ limit: 15 }).then(({ status, data }) => {
      if (!alive) return;
      if (status === 200 && data?.results) setActivity(data.results);
      setActivityLoading(false);
    });
    return () => { alive = false; };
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 min-w-0">
      {/* Recent Orders */}
      <Card className="lg:col-span-7">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle>Recent Orders</CardTitle>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="Search product, customer..."
                value={ordersSearch}
                onChange={(e) => setOrdersSearch(e.target.value)}
                className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg bg-white w-full sm:w-48"
              />
              <select
                value={ordersStatusFilter}
                onChange={(e) => setOrdersStatusFilter(e.target.value)}
                className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value="">All statuses</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {ordersLoading ? (
            <div className="animate-pulse px-4 py-8 space-y-3">
              <div className="h-4 bg-gray-200 rounded w-3/4" />
              <div className="h-4 bg-gray-200 rounded w-1/2" />
              <div className="h-4 bg-gray-200 rounded w-2/3" />
              <div className="h-4 bg-gray-100 rounded w-1/3" />
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="text-center text-gray-500 py-8">No orders found</div>
          ) : (
            <div className="overflow-x-auto -mx-px">
            <DataTable>
              <THead>
                <TH className="w-10">No</TH>
                <TH>Order ID</TH>
                <TH>Customer</TH>
                <TH>Product</TH>
                <TH align="right" className="w-16">Qty</TH>
                <TH align="right" className="w-24">Total</TH>
                <TH className="w-28">Status</TH>
              </THead>
              <TBody>
                {filteredOrders.slice(0, 10).map((order, idx) => (
                  <TR key={order.id} onClick={() => router.push(`/orders?q=${order.id}`)}>
                    <TD subtle>{idx + 1}</TD>
                    <TD className="font-medium">#{order.id}</TD>
                    <TD>{order.shipping_name || order.email}</TD>
                    <TD>{order.first_item_product_name ?? `${order.items_count} items`}</TD>
                    <TD align="right">{order.items_count}</TD>
                    <TD align="right" className="font-medium">{formatCents(order.total_cents)}</TD>
                    <TD>
                      <StatusPill tone={statusTone(order.status)}>
                        {order.status}
                      </StatusPill>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </DataTable>
            </div>
          )}
          {!ordersLoading && filteredOrders.length > 0 && (
            <div className="px-4 py-2 border-t border-gray-200">
              <Link href="/orders" className="text-sm text-indigo-600 hover:text-indigo-700">
                See all orders →
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {activityLoading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-gray-200 rounded w-full" />
              <div className="h-4 bg-gray-200 rounded w-4/5" />
              <div className="h-4 bg-gray-200 rounded w-3/4" />
              <div className="h-4 bg-gray-100 rounded w-2/3" />
            </div>
          ) : activity.length === 0 ? (
            <div className="text-center text-gray-500 py-8">No recent activity</div>
          ) : (
            <ul className="space-y-4">
              {activity.map((item, idx) => (
                <li key={`${item.at}-${idx}`} className="flex gap-3 text-sm">
                  <span className="text-gray-400 shrink-0 tabular-nums">
                    {formatActivityTime(item.at)}
                  </span>
                  <span className="text-gray-700">{item.description}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
