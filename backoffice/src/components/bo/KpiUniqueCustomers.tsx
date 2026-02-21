"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";
import { SummaryKpiCard } from "./SummaryKpiCard";
import { getCustomersSummary } from "@/lib/metrics";
import { useDashboardRange } from "./DashboardRangeContext";
import type { DashboardRangeKey } from "./DashboardRangeContext";

function rangeToDateParams(range: DashboardRangeKey): { date_from: string; date_to: string } {
  const now = new Date();
  const to = now.toISOString().split("T")[0];
  const from = new Date(now);
  if (range === "7d") from.setDate(from.getDate() - 7);
  else if (range === "14d") from.setDate(from.getDate() - 14);
  else if (range === "30d") from.setDate(from.getDate() - 30);
  else from.setDate(from.getDate() - 90);
  return { date_from: from.toISOString().split("T")[0], date_to: to };
}

export default function KpiUniqueCustomers() {
  const { range, options, compare } = useDashboardRange();
  const [uniqueCustomers, setUniqueCustomers] = useState<number | null>(null);
  const [compareUnique, setCompareUnique] = useState<number | null>(null);
  const [newCustomers, setNewCustomers] = useState<number | null>(null);
  const [returningCustomers, setReturningCustomers] = useState<number | null>(null);
  const [repeatRate, setRepeatRate] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const rangeLabel = useMemo(
    () => options.find((o) => o.key === range)?.label ?? range,
    [options, range]
  );

  const refetch = useCallback(() => {
    const { date_from, date_to } = rangeToDateParams(range);
    setIsLoading(true);
    setError(false);
    getCustomersSummary({ date_from, date_to, compare })
      .then(({ status, data }) => {
        if (status === 200 && data) {
          setUniqueCustomers(data.kpis.unique_customers);
          setCompareUnique(data.compare?.unique_customers ?? null);
          setNewCustomers(data.kpis.new_customers);
          setReturningCustomers(data.kpis.returning_customers);
          setRepeatRate(data.kpis.repeat_purchase_rate);
          setError(false);
        } else {
          setError(true);
        }
        setIsLoading(false);
      })
      .catch(() => {
        setError(true);
        setIsLoading(false);
      });
  }, [range, compare]);

  useEffect(() => {
    let alive = true;
    const { date_from, date_to } = rangeToDateParams(range);

    queueMicrotask(() => {
      if (alive) {
        setIsLoading(true);
        setError(false);
      }
    });
    getCustomersSummary({ date_from, date_to, compare })
      .then(({ status, data }) => {
        if (!alive) return;
        if (status === 200 && data) {
          setUniqueCustomers(data.kpis.unique_customers);
          setCompareUnique(data.compare?.unique_customers ?? null);
          setNewCustomers(data.kpis.new_customers);
          setReturningCustomers(data.kpis.returning_customers);
          setRepeatRate(data.kpis.repeat_purchase_rate);
          setError(false);
        } else {
          setError(true);
        }
        setIsLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setError(true);
        setIsLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [range, compare]);

  const displayValue = useMemo(() => {
    if (uniqueCustomers == null) return "—";
    return uniqueCustomers.toLocaleString();
  }, [uniqueCustomers]);

  const delta = useMemo(() => {
    if (uniqueCustomers == null || compareUnique == null) return null;
    if (compareUnique === 0) return null;
    return (uniqueCustomers - compareUnique) / compareUnique;
  }, [uniqueCustomers, compareUnique]);

  const deltaText = useMemo(() => {
    if (!compare) return null;
    if (delta != null) {
      const pct = Math.abs(delta) * 100;
      const sign = delta >= 0 ? "+" : "-";
      return `${sign}${pct.toFixed(1)}%`;
    }
    // Show "vs previous period" even when no computable delta (e.g. no prior data)
    if (compareUnique !== null) return "—";
    return null;
  }, [compare, delta, compareUnique]);

  const deltaClassName = useMemo(() => {
    if (delta == null) return "text-gray-500";
    return delta >= 0 ? "text-green-600" : "text-red-600";
  }, [delta]);

  if (isLoading && uniqueCustomers == null) {
    return <KpiCardSkeleton />;
  }

  if (error && uniqueCustomers == null) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Unique Customers</CardTitle>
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

  const breakdown = (
    <div className="space-y-3">
      {newCustomers != null && (
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-gray-600">New</span>
            <span className="text-gray-900 font-medium">{newCustomers.toLocaleString()}</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500"
              style={{
                width: uniqueCustomers ? `${Math.min(100, (newCustomers / uniqueCustomers) * 100)}%` : "0%",
              }}
            />
          </div>
        </div>
      )}
      {returningCustomers != null && (
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-gray-600">Returning</span>
            <span className="text-gray-900 font-medium">{returningCustomers!.toLocaleString()}</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-500"
              style={{
                width:
                  uniqueCustomers && returningCustomers != null
                    ? `${Math.min(100, (returningCustomers / uniqueCustomers) * 100)}%`
                    : "0%",
              }}
            />
          </div>
        </div>
      )}
      {repeatRate != null && (
        <div className="text-sm text-gray-600">
          Repeat rate: {(repeatRate * 100).toFixed(1)}%
        </div>
      )}
    </div>
  );

  return (
    <SummaryKpiCard
      title="Unique Customers"
      subtitle={rangeLabel}
      value={displayValue}
      delta={deltaText}
      deltaClassName={deltaClassName}
      compareLabel={compare ? "vs previous period" : undefined}
      headerAction={
        <Link href="/customers" className="text-xs text-indigo-600 hover:text-indigo-700">
          See All
        </Link>
      }
    >
      {breakdown}
    </SummaryKpiCard>
  );
}
