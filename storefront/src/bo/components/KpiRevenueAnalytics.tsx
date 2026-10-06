"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import KpiCardSkeleton from "@/bo/ui/KpiCardSkeleton";
import { BoKpiCard } from "./BoKpiCard";
import { getRevenueAnalytics, type RevenueAnalyticsPoint } from "@/bo/lib/metrics";
import { polyline } from "@/bo/lib/chart-utils";
import { useDashboardRange } from "./DashboardRangeContext";
import type { DashboardRangeKey } from "./DashboardRangeContext";

type Props = { className?: string };

function dashboardRangeToApiRange(range: DashboardRangeKey): string {
  if (range === "7d") return "7d";
  if (range === "30d") return "this_month";
  return "3m";
}

function formatAxisDate(day: string): string {
  const d = new Date(`${day}T12:00:00`);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function KpiRevenueAnalytics({ className }: Props) {
  const { range, options } = useDashboardRange();
  const apiRange = dashboardRangeToApiRange(range);
  const [points, setPoints] = useState<RevenueAnalyticsPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);

  const rangeLabel = useMemo(
    () => options.find((o) => o.key === range)?.label ?? range,
    [options, range]
  );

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

      if (data.warning) setWarning(data.warning);

      setPoints(data.points || []);
      setIsLoading(false);
    }

    run();
    return () => {
      alive = false;
    };
  }, [apiRange]);

  const chart = useMemo(() => {
    const width = 640;
    const height = 210;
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

  const axisLabels = useMemo(() => {
    if (points.length === 0) return [];
    if (points.length <= 5) return points.map((p) => formatAxisDate(p.day));
    const indices = [0, Math.floor(points.length / 4), Math.floor(points.length / 2), Math.floor((3 * points.length) / 4), points.length - 1];
    return [...new Set(indices)].map((i) => formatAxisDate(points[i].day));
  }, [points]);

  if (isLoading && points.length === 0 && !warning) {
    return <KpiCardSkeleton className={className} />;
  }

  if (hasError && points.length === 0) {
    return (
      <BoKpiCard className={className} title="Revenue Analytics" subtitle={`Daily net sales · ${rangeLabel}`}>
        <p className="card-sub">Failed to load</p>
        <button type="button" onClick={refetch} className="link-mono">
          Retry
        </button>
      </BoKpiCard>
    );
  }

  return (
    <BoKpiCard
      className={className}
      title="Revenue Analytics"
      subtitle={`Daily net sales · ${rangeLabel}`}
      headAction={
        <div className="legend">
          <span className="lg">
            <span className="sw" style={{ background: "#0d9488" }} />
            Revenue
          </span>
          <span className="lg">
            <span className="sw" style={{ background: "var(--accent2)" }} />
            Orders
          </span>
        </div>
      }
    >
      {isLoading ? (
        <p className="card-sub">Loading…</p>
      ) : hasError ? (
        <p className="card-sub" title="Failed to load revenue analytics">
          Failed to load
        </p>
      ) : warning ? (
        <p className="card-sub">{warning}</p>
      ) : !chart.hasData ? (
        <p className="card-sub">No data yet</p>
      ) : (
        <>
          <svg viewBox={`0 0 ${chart.width} ${chart.height}`} preserveAspectRatio="none" style={{ width: "100%", height: 210 }}>
            <g stroke="#eef1f4" strokeWidth="1">
              <line x1="0" y1="40" x2={chart.width} y2="40" />
              <line x1="0" y1="90" x2={chart.width} y2="90" />
              <line x1="0" y1="140" x2={chart.width} y2="140" />
              <line x1="0" y1="190" x2={chart.width} y2="190" />
            </g>
            <line
              x1={chart.pad}
              y1={chart.height - chart.pad}
              x2={chart.width - chart.pad}
              y2={chart.height - chart.pad}
              stroke="#eef1f4"
              strokeWidth="1"
            />
            <polyline
              points={chart.revenueLine}
              fill="none"
              stroke="#0d9488"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points={chart.ordersLine}
              fill="none"
              stroke="var(--accent2)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.9"
            />
          </svg>
          {axisLabels.length > 0 ? (
            <div className="drow" style={{ marginTop: 8, fontSize: 11, color: "var(--muted-2)" }}>
              {axisLabels.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
          ) : null}
        </>
      )}
    </BoKpiCard>
  );
}
