"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getOrdersSummary, getCustomersSummary, getFinanceSummary, getAnalyticsFeed } from "@/lib/metrics";
import { useCurrency } from "@/contexts/CurrencyContext";

/** Phase 6: Analytics & Reports — filtered views on existing aggregates. */
export default function AnalyticsPage() {
  const { formatCents } = useCurrency();
  const [range, setRange] = useState("30d");
  const [ordersSummary, setOrdersSummary] = useState<Awaited<ReturnType<typeof getOrdersSummary>>["data"]>(null);
  const [customersSummary, setCustomersSummary] = useState<Awaited<ReturnType<typeof getCustomersSummary>>["data"]>(null);
  const [financeSummary, setFinanceSummary] = useState<Awaited<ReturnType<typeof getFinanceSummary>>["data"]>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchAll = useCallback(async () => {
    const to = new Date();
    const from = new Date();
    if (range === "7d") from.setDate(from.getDate() - 7);
    else if (range === "14d") from.setDate(from.getDate() - 14);
    else if (range === "90d") from.setDate(from.getDate() - 90);
    else from.setDate(from.getDate() - 30);
    const date_from = from.toISOString().split("T")[0];
    const date_to = to.toISOString().split("T")[0];
    setIsLoading(true);
    setError(false);
    const [ordersRes, customersRes, financeRes] = await Promise.all([
      getOrdersSummary({ range, compare: false, status: "paid" }),
      getCustomersSummary({ date_from, date_to }),
      getFinanceSummary({ range }),
    ]);
    if (ordersRes.status === 200) setOrdersSummary(ordersRes.data);
    else setError(true);
    if (customersRes.status === 200) setCustomersSummary(customersRes.data);
    if (financeRes.status === 200) setFinanceSummary(financeRes.data);
    setIsLoading(false);
  }, [range]);

  useEffect(() => {
    queueMicrotask(() => fetchAll());
  }, [fetchAll]);

  const rangeLabel = range === "7d" ? "Last 7 days" : range === "14d" ? "Last 14 days" : range === "90d" ? "Last 90 days" : "Last 30 days";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        subtitle="Combined view of orders, customers, and revenue (export when needed)"
        right={
          <div className="flex items-center gap-2">
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="text-sm border border-gray-300 rounded px-2 py-1.5 bg-white"
            >
              <option value="7d">7 days</option>
              <option value="14d">14 days</option>
              <option value="30d">30 days</option>
              <option value="90d">90 days</option>
            </select>
            <Button variant="secondary" size="sm" onClick={fetchAll}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
          </div>
        }
      />

      {isLoading && (
        <Card><CardContent className="py-12"><div className="text-center text-gray-500">Loading…</div></CardContent></Card>
      )}
      {error && !ordersSummary && (
        <Card><CardContent className="py-12"><div className="text-center text-red-600">Failed to load analytics</div></CardContent></Card>
      )}

      {!isLoading && (ordersSummary || customersSummary || financeSummary) && (
        <>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader><CardTitle className="text-sm">Orders ({rangeLabel})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {ordersSummary?.kpis && (
                <>
                  <div className="flex justify-between text-sm"><span>Net sales</span><span className="font-medium">{formatCents(ordersSummary.kpis.net_merch_sales_cents)}</span></div>
                  <div className="flex justify-between text-sm"><span>Orders paid</span><span className="font-medium">{ordersSummary.kpis.orders_paid}</span></div>
                  <div className="flex justify-between text-sm"><span>AOV</span><span className="font-medium">{formatCents(ordersSummary.kpis.aov_cents)}</span></div>
                </>
              )}
              {!ordersSummary?.kpis && <span className="text-gray-400 text-sm">—</span>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm">Customers ({rangeLabel})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {customersSummary?.kpis && (
                <>
                  <div className="flex justify-between text-sm"><span>Unique</span><span className="font-medium">{customersSummary.kpis.unique_customers}</span></div>
                  <div className="flex justify-between text-sm"><span>New / Returning</span><span className="font-medium">{customersSummary.kpis.new_customers} / {customersSummary.kpis.returning_customers}</span></div>
                  <div className="flex justify-between text-sm"><span>Avg. lifetime value</span><span className="font-medium">{customersSummary.kpis.avg_lifetime_spend_cents != null ? formatCents(customersSummary.kpis.avg_lifetime_spend_cents) : "—"}</span></div>
                </>
              )}
              {!customersSummary?.kpis && <span className="text-gray-400 text-sm">—</span>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm">Finance ({rangeLabel})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {financeSummary?.kpis && (
                <>
                  <div className="flex justify-between text-sm"><span>Revenue</span><span className="font-medium">{formatCents(financeSummary.kpis.revenue_cents)}</span></div>
                  <div className="flex justify-between text-sm"><span>Gross profit</span><span className="font-medium">{formatCents(financeSummary.kpis.gross_profit_cents)}</span></div>
                  <div className="flex justify-between text-sm"><span>Orders</span><span className="font-medium">{financeSummary.kpis.orders_count}</span></div>
                </>
              )}
              {!financeSummary?.kpis && <span className="text-gray-400 text-sm">—</span>}
            </CardContent>
          </Card>
        </div>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-sm">Data feed &amp; reports</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">
              Export combined analytics as JSON for BI tools or custom reports. Use the same date range as above.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  const to = new Date();
                  const from = new Date();
                  if (range === "7d") from.setDate(from.getDate() - 7);
                  else if (range === "14d") from.setDate(from.getDate() - 14);
                  else if (range === "90d") from.setDate(from.getDate() - 90);
                  else from.setDate(from.getDate() - 30);
                  const date_from = from.toISOString().split("T")[0];
                  const date_to = to.toISOString().split("T")[0];
                  const { status, data } = await getAnalyticsFeed({ date_from, date_to });
                  if (status === 200 && data && !("error" in data)) {
                    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(blob);
                    a.download = `analytics-feed-${date_from}-${date_to}.json`;
                    a.click();
                    URL.revokeObjectURL(a.href);
                  }
                }}
              >
                <Download className="h-4 w-4 mr-1" />
                Export JSON
              </Button>
            </div>
            <p className="text-xs text-gray-500">
              Custom reports: Sales by product, cohort analysis — coming soon. Use the dashboard and Orders/Finance pages for now.
            </p>
          </CardContent>
        </Card>
        </>
      )}
    </div>
  );
}
