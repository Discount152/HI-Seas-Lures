"use client";

import { useCallback, useMemo, useState } from "react";
import { RefreshCw, ExternalLink } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getDiscountsSummary, type DiscountsSummaryResponse } from "@/lib/metrics";
import { storefrontBaseUrl } from "@/lib/django";
import { useCurrency } from "@/contexts/CurrencyContext";
import { polyline } from "@/lib/chart-utils";
import { useBoFetch } from "@/lib/useBoFetch";

export default function DiscountsPage() {
  const { formatCents } = useCurrency();
  const [range, setRange] = useState("30d");
  const fetcher = useCallback(
    () => getDiscountsSummary({ range }),
    [range]
  );
  const { data: summary, isLoading, error, refetch } = useBoFetch<DiscountsSummaryResponse>({ fetcher });

  const hasNoData = summary && summary.kpis.discounted_orders_count === 0 && summary.kpis.total_discount_cents === 0;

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
          <div className="flex items-center gap-2">
            <a
              href={storefrontBaseUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <ExternalLink className="h-4 w-4" />
              View storefront
            </a>
            <Button variant="secondary" size="sm" onClick={refetch}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
          </div>
        }
      />

      {/* Empty state: API succeeded but no discount data */}
      {hasNoData && (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-gray-600">
              No discount data yet. Data will appear once you have paid orders with discounts in the selected period.
            </div>
          </CardContent>
        </Card>
      )}

      {/* KPIs */}
      {summary && !hasNoData && (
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
      {summary && !hasNoData && chartData && (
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
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="text-gray-600">
                No discount analytics available. This may be because there&apos;s no data yet or the server couldn&apos;t be reached.
              </span>
              <Button variant="secondary" size="sm" onClick={refetch}>
                <RefreshCw className="h-4 w-4 mr-1" />
                Try again
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
