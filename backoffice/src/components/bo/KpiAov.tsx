"use client";

import { useCallback, useMemo } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";
import { getOrdersSummary } from "@/lib/metrics";
import { formatCents } from "@/lib/format";
import { useBoFetch } from "@/lib/useBoFetch";
import { useDashboardRange } from "./DashboardRangeContext";

export default function KpiAov() {
  const { range } = useDashboardRange();
  const fetcher = useCallback(
    () => getOrdersSummary({ range, compare: true, status: "paid" }),
    [range]
  );
  const { data, isLoading, error, refetch } = useBoFetch({ fetcher });

  const aovCents = data?.kpis.aov_cents ?? null;

  const displayValue = useMemo(() => {
    if (aovCents == null) return "—";
    return formatCents(aovCents);
  }, [aovCents]);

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
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Average Order Value</CardTitle>
          <Link href="/orders" className="text-xs text-indigo-600 hover:text-indigo-700">
            See Orders
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-gray-900">{displayValue}</div>
        <div className="mt-2 text-sm text-gray-500">
          Paid orders only · {range === "7d" ? "Last 7 days" : range === "30d" ? "Last 30 days" : "Last 90 days"}
        </div>
      </CardContent>
    </Card>
  );
}
