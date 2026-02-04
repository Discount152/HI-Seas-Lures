"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getRevenueAnalytics, type RevenueAnalyticsPoint } from "@/lib/metrics";

type RangeKey = "7d" | "14d" | "this_month" | "3m" | "6m" | "12m";

const OPTIONS: Array<{ key: RangeKey; label: string }> = [
  { key: "7d", label: "Last 7 Days" },
  { key: "14d", label: "14 Days" },
  { key: "this_month", label: "This Month" },
  { key: "3m", label: "Past 3 Months" },
  { key: "6m", label: "Past 6 Months" },
  { key: "12m", label: "Past 12 Months" },
];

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
  const [range, setRange] = useState<RangeKey>("7d");
  const [points, setPoints] = useState<RevenueAnalyticsPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;

    async function run() {
      setIsLoading(true);
      setHasError(false);
      setWarning(null);

      const { status, data } = await getRevenueAnalytics(range);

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
  }, [range]);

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
        <div className="flex items-center justify-between">
          <CardTitle>Revenue Analytics</CardTitle>

          <select
            value={range}
            onChange={(e) => setRange(e.target.value as RangeKey)}
            className="text-xs border border-gray-300 rounded px-2 py-1 bg-white text-gray-700"
            aria-label="Revenue Analytics Range"
          >
            {OPTIONS.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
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
