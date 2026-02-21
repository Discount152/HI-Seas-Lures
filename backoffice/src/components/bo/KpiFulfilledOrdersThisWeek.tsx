"use client";

import { useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";
import { SummaryKpiCard } from "./SummaryKpiCard";
import { getOrdersSummary } from "@/lib/metrics";
import { useBoFetch } from "@/lib/useBoFetch";
import { useDashboardRange } from "./DashboardRangeContext";

export default function KpiFulfilledOrdersThisWeek() {
  const { range, options, compare } = useDashboardRange();
  const fetcher = useCallback(
    () => getOrdersSummary({ range, compare, status: "paid" }),
    [range, compare]
  );
  const { data: summary, isLoading, error, refetch } = useBoFetch({ fetcher });

  const rangeLabel = useMemo(
    () => options.find((o) => o.key === range)?.label ?? range,
    [options, range]
  );

  const ordersPaid = summary?.kpis.orders_paid ?? null;
  const prevOrdersPaid = summary?.compare?.orders_paid ?? null;

  const delta = useMemo(() => {
    if (ordersPaid == null || prevOrdersPaid == null) return null;
    if (prevOrdersPaid === 0) return null;
    return (ordersPaid - prevOrdersPaid) / prevOrdersPaid;
  }, [ordersPaid, prevOrdersPaid]);

  const deltaText = useMemo(() => {
    if (delta == null) return "—";
    const pct = Math.abs(delta) * 100;
    const sign = delta >= 0 ? "+" : "-";
    return `${sign}${pct.toFixed(1)}%`;
  }, [delta]);

  const deltaClass = useMemo(() => {
    if (delta == null) return "text-gray-500";
    return delta >= 0 ? "text-green-600" : "text-red-600";
  }, [delta]);

  const valueText = useMemo(() => {
    if (ordersPaid == null) return "—";
    return ordersPaid.toLocaleString();
  }, [ordersPaid]);

  if (isLoading && ordersPaid == null) {
    return <KpiCardSkeleton />;
  }

  if (error && ordersPaid == null) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Orders Paid</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            <span className="text-sm text-red-600">Failed to load</span>
            <button type="button" onClick={() => refetch()} className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">
              Retry
            </button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <SummaryKpiCard
      title="Orders Paid"
      subtitle={rangeLabel}
      value={valueText}
      delta={compare && summary?.compare != null ? deltaText : null}
      deltaClassName={deltaClass}
      compareLabel={compare ? "vs previous period" : undefined}
      headerAction={
        <div className="h-8 w-8 rounded bg-gray-100 flex items-center justify-center">
          <svg className="h-4 w-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
        </div>
      }
    />
  );
}
