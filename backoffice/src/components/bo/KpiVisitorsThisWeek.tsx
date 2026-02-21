"use client";

import { useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { SummaryKpiCard } from "./SummaryKpiCard";
import { getVisitorsRangeCompare } from "@/lib/metrics";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";
import { useBoFetch } from "@/lib/useBoFetch";
import { useDashboardRange } from "./DashboardRangeContext";

export default function KpiVisitorsThisWeek() {
  const { range, options, compare } = useDashboardRange();
  const fetcher = useCallback(
    () => getVisitorsRangeCompare({ range, compare }),
    [range, compare]
  );
  const { data, isLoading, error, refetch } = useBoFetch({ fetcher });

  const rangeLabel = useMemo(
    () => options.find((o) => o.key === range)?.label ?? range,
    [options, range]
  );

  const visitors = data?.visitors ?? null;
  const prevVisitors = data?.compare?.visitors ?? null;

  const delta = useMemo(() => {
    if (visitors == null || prevVisitors == null) return null;
    if (prevVisitors === 0) return null;
    return (visitors - prevVisitors) / prevVisitors;
  }, [visitors, prevVisitors]);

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
    if (visitors == null) return "—";
    return visitors.toLocaleString();
  }, [visitors]);

  if (isLoading && visitors == null) {
    return <KpiCardSkeleton />;
  }

  if (error && visitors == null) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Total Visitors</CardTitle>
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
      title="Total Visitors"
      subtitle={rangeLabel}
      value={valueText}
      delta={compare && data?.compare != null ? deltaText : null}
      deltaClassName={deltaClass}
      compareLabel={compare ? "vs previous period" : undefined}
      headerAction={
        <div className="h-8 w-8 rounded bg-gray-100 flex items-center justify-center">
          <svg className="h-4 w-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        </div>
      }
    />
  );
}
