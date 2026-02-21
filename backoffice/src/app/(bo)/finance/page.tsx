"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getFinanceSummary, type FinanceSummaryResponse } from "@/lib/metrics";
import { formatCents } from "@/lib/format";
import { polyline } from "@/lib/chart-utils";

/** Phase 5: Finance & Accounting — revenue, COGS, gross profit (COGS/expenses when data exists). */
export default function FinancePage() {
  const [summary, setSummary] = useState<FinanceSummaryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [range, setRange] = useState("30d");

  const fetchSummary = useCallback(async () => {
    setIsLoading(true);
    setError(false);
    const { status, data } = await getFinanceSummary({ range });
    if (status === 200 && data) setSummary(data);
    else setError(true);
    setIsLoading(false);
  }, [range]);

  useEffect(() => {
    queueMicrotask(() => fetchSummary());
  }, [fetchSummary]);

  const chartData = useMemo(() => {
    if (!summary?.series_daily?.length) return null;
    const width = 640;
    const height = 200;
    const pad = 12;
    const values = summary.series_daily.map((d) => d.revenue_cents);
    return { width, height, pad, line: polyline(values, width, height, pad) };
  }, [summary]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Finance"
        subtitle="Revenue, COGS, and gross profit (COGS/expense data when available)"
        right={
          <Button variant="secondary" size="sm" onClick={fetchSummary}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </Button>
        }
      />

      {summary && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <Card>
              <CardHeader><CardTitle className="text-sm">Revenue</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.revenue_cents)}</div></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">COGS</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.cogs_cents)}</div></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">Gross profit</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.gross_profit_cents)}</div></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">Tax</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.tax_cents)}</div></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">Orders</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold text-gray-900">{summary.kpis.orders_count.toLocaleString()}</div></CardContent>
            </Card>
          </div>

          {chartData && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Revenue over time</CardTitle>
                  <select
                    value={range}
                    onChange={(e) => setRange(e.target.value)}
                    className="text-xs border border-gray-300 rounded px-2 py-1 bg-white"
                  >
                    <option value="7d">7 days</option>
                    <option value="14d">14 days</option>
                    <option value="30d">30 days</option>
                    <option value="90d">90 days</option>
                  </select>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-center justify-center">
                  <svg viewBox={`0 0 ${chartData.width} ${chartData.height}`} className="w-full h-[200px]">
                    <line x1={chartData.pad} y1={chartData.height - chartData.pad} x2={chartData.width - chartData.pad} y2={chartData.height - chartData.pad} stroke="rgb(229 231 235)" strokeWidth="1" />
                    <polyline points={chartData.line} fill="none" stroke="rgb(var(--accent))" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {isLoading && <Card><CardContent className="py-12"><div className="text-center text-gray-500">Loading…</div></CardContent></Card>}
      {error && <Card><CardContent className="py-12"><div className="text-center text-red-600">Failed to load</div></CardContent></Card>}
    </div>
  );
}
