"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";
import { getRevenueAnalytics, type RevenueAnalyticsPoint } from "@/lib/metrics";
import { useDashboardRange } from "./DashboardRangeContext";
import type { DashboardRangeKey } from "./DashboardRangeContext";

function dashboardRangeToApiRange(range: DashboardRangeKey): string {
  if (range === "7d") return "7d";
  if (range === "30d") return "this_month";
  return "3m"; // 90d -> 3 months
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

export default function KpiRevenueAnalytics() {
  const { range } = useDashboardRange();
  const apiRange = dashboardRangeToApiRange(range);
  const [points, setPoints] = useState<RevenueAnalyticsPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);
    setWarning(null);
    const { status, data } = await getRevenueAnalytics(apiRange);
    if (status !== 200 || !data) {
      setHasError(true);
      setPoints([]);
    } else {
      if (data.warning) setWarning(data.warning);
      setPoints(data.points || []);
    }
    setIsLoading(false);
  }, [apiRange]);

  useEffect(() => {
    let alive = true;

    async function run() {
      setIsLoading(true);
      setHasError(false);
      setWarning(null);

      const { status, data } = await getRevenueAnalytics(apiRange);

      if (!alive) return;

      if (status !== 200 || !data) {
        setHasError(true);
        setPoints([]);
        setIsLoading(false);
        return;
      }

      if (data.warning) {
        setWarning(data.warning);
      }

      setPoints(data.points || []);
      setIsLoading(false);
    }

    run();
    return () => {
      alive = false;
    };
  }, [apiRange]);

  if (isLoading && points.length === 0 && !warning) {
    return <KpiCardSkeleton />;
  }

  if (hasError && points.length === 0) {
    return (
      <Card className="md:col-span-6">
        <CardHeader>
          <CardTitle>Revenue Analytics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center gap-3 py-8">
            <span className="text-sm text-red-600">Failed to load</span>
            <button type="button" onClick={refetch} className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">
              Retry
            </button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const chart = useMemo(() => {
    const width = 640;
    const height = 220;
    const pad = 12;

    const revenue = points.map((p) => p.revenue_cents);
    const orders = points.map((p) => p.orders);

    return {
      width,
      height,
      pad,
      revenueLine: polyline(revenue, width, height, pad),
      ordersLine: polyline(orders, width, height, pad),
      hasData: points.length > 0,
    };
  }, [points]);

  return (
    <Card className="md:col-span-6">
      <div className="absolute top-3 right-3 text-xs font-medium text-gray-400">[4]</div>
      <CardHeader>
        <CardTitle>Revenue Analytics</CardTitle>
      </CardHeader>

      <CardContent>
        <div className="h-64 flex items-center justify-center text-gray-400">
          {isLoading ? (
            <span>Loading…</span>
          ) : hasError ? (
            <span title="Failed to load revenue analytics">⚠ Failed to load</span>
          ) : warning ? (
            <div className="text-center">
              <span className="text-amber-600">⚠ {warning}</span>
            </div>
          ) : !chart.hasData ? (
            <span>No data yet</span>
          ) : (
            <div className="w-full">
              <svg viewBox={`0 0 ${chart.width} ${chart.height}`} className="w-full h-[220px]">
                <line
                  x1={chart.pad}
                  y1={chart.height - chart.pad}
                  x2={chart.width - chart.pad}
                  y2={chart.height - chart.pad}
                  stroke="rgb(229 231 235)"
                  strokeWidth="1"
                />

                {/* Revenue line */}
                <polyline
                  points={chart.revenueLine}
                  fill="none"
                  stroke="rgb(var(--accent))"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Orders line */}
                <polyline
                  points={chart.ordersLine}
                  fill="none"
                  stroke="rgb(var(--accent2))"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.9"
                />
              </svg>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
