"use client";

import { useCallback, useMemo } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";
import { SummaryKpiCard } from "./SummaryKpiCard";
import { getOrdersSummary } from "@/lib/metrics";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useBoFetch } from "@/lib/useBoFetch";
import { useDashboardRange } from "./DashboardRangeContext";

export default function KpiAov() {
  const { formatCents } = useCurrency();
  const { range, options, compare } = useDashboardRange();
  const fetcher = useCallback(
    () => getOrdersSummary({ range, compare, status: "paid" }),
    [range, compare]
  );
  const { data, isLoading, error, refetch } = useBoFetch({ fetcher });

  const aovCents = data?.kpis.aov_cents ?? null;
  const rangeLabel = useMemo(
    () => options.find((o) => o.key === range)?.label ?? range,
    [options, range]
  );

  const prevAovCents = useMemo(() => {
    const c = data?.compare;
    if (!c || c.orders_paid === 0) return null;
    return Math.round(c.net_merch_sales_cents / c.orders_paid);
  }, [data?.compare]);

  const delta = useMemo(() => {
    if (aovCents == null || prevAovCents == null) return null;
    if (prevAovCents === 0) return null;
    return (aovCents - prevAovCents) / prevAovCents;
  }, [aovCents, prevAovCents]);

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

  const displayValue = useMemo(() => {
    if (aovCents == null) return "—";
    return formatCents(aovCents);
  }, [aovCents, formatCents]);

  if (isLoading && aovCents == null) {
    return <KpiCardSkeleton />;
  }

  if (error && aovCents == null) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Average Order Value</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            <span className="text-sm text-red-600">Failed to load</span>
            <button type="button" onClick={refetch} className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">
              Retry
            </button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <SummaryKpiCard
      title="Average Order Value"
      subtitle={rangeLabel}
      value={displayValue}
      delta={compare && data?.compare != null ? deltaText : null}
      deltaClassName={deltaClass}
      compareLabel={compare ? "vs previous period" : undefined}
      headerAction={
        <Link href="/orders" className="text-xs text-indigo-600 hover:text-indigo-700">
          See Orders
        </Link>
      }
    />
  );
}
