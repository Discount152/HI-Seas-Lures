"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getDiscountsSummary, type DiscountsSummaryResponse } from "@/lib/metrics";

function formatCents(cents: number) {
  return `€${(cents / 100).toFixed(2)}`;
}

function polyline(values: number[], width: number, height: number, pad: number): string {
  const n = values.length;
  if (n === 0) return "";
  const maxV = Math.max(...values, 1);
  const w = Math.max(width - pad * 2, 1);
  const h = Math.max(height - pad * 2, 1);
  return values
    .map((v, i) => {
      const x = pad + (n === 1 ? w / 2 : (i / (n - 1)) * w);
      const y = pad + (1 - v / maxV) * h;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
}

export default function DiscountsPage() {
  const [summary, setSummary] = useState<DiscountsSummaryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [range, setRange] = useState("30d");

  const fetchSummary = async () => {
    setIsLoading(true);
    setError(false);
    const { status, data } = await getDiscountsSummary({ range });
    if (status === 200 && data) {
      setSummary(data);
    } else {
      setError(true);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchSummary();
  }, [range]);

  const chartData = useMemo(() => {
    if (!summary?.series_daily) return null;
    const width = 640;
    const height = 200;
    const pad = 12;
    const discount = summary.series_daily.map((d) => d.discount_cents);
    const share = summary.series_daily.map((d) => d.discounted_share);
    return {
      width,
      height,
      pad,
      discountLine: polyline(discount, width, height, pad),
      shareLine: polyline(share, width, height, pad),
    };
  }, [summary]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Discounts"
        subtitle="Discount impact analytics (no coupon codes yet)"
        right={
          <Button variant="secondary" size="sm" onClick={fetchSummary}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </Button>
        }
      />

      {/* KPIs */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Discounted Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{summary.kpis.discounted_orders_count}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Total Discount Amount</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.total_discount_cents)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Avg Discount/Order</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.avg_discount_per_discounted_cents)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Discounted Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.discounted_revenue_cents)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">AOV Discounted</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.aov_discounted_cents)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">AOV Non-Discounted</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.aov_non_discounted_cents)}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Charts */}
      {summary && chartData && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Discount Amount Over Time</CardTitle>
                <select
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                  className="text-xs border border-gray-300 rounded px-2 py-1 bg-white"
                >
                  <option value="7d">7 Days</option>
                  <option value="14d">14 Days</option>
                  <option value="30d">30 Days</option>
                </select>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center">
                <svg viewBox={`0 0 ${chartData.width} ${chartData.height}`} className="w-full h-[200px]">
                  <line
                    x1={chartData.pad}
                    y1={chartData.height - chartData.pad}
                    x2={chartData.width - chartData.pad}
                    y2={chartData.height - chartData.pad}
                    stroke="rgb(229 231 235)"
                    strokeWidth="1"
                  />
                  <polyline
                    points={chartData.discountLine}
                    fill="none"
                    stroke="rgb(var(--accent))"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Discounted Orders Share</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center">
                <svg viewBox={`0 0 ${chartData.width} ${chartData.height}`} className="w-full h-[200px]">
                  <line
                    x1={chartData.pad}
                    y1={chartData.height - chartData.pad}
                    x2={chartData.width - chartData.pad}
                    y2={chartData.height - chartData.pad}
                    stroke="rgb(229 231 235)"
                    strokeWidth="1"
                  />
                  <polyline
                    points={chartData.shareLine}
                    fill="none"
                    stroke="rgb(var(--accent2))"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {isLoading && (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-gray-500">Loading discount analytics…</div>
          </CardContent>
        </Card>
      )}

      {error && (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-red-600">Failed to load discount analytics</div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
