"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/bo/ui/Card";
import KpiCardSkeleton from "@/bo/ui/KpiCardSkeleton";
import { SummaryKpiCard } from "./SummaryKpiCard";
import { getCustomersSummary } from "@/bo/lib/metrics";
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

export default function KpiUniqueCustomers({ className }: { className?: string }) {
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

  const deltaDirection = useMemo((): "up" | "down" | "neutral" => {
    if (delta == null) return "neutral";
    return delta >= 0 ? "up" : "down";
  }, [delta]);

  if (isLoading && uniqueCustomers == null) {
    return <KpiCardSkeleton className={className} />;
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
            <button type="button" onClick={refetch} className="link-mono">
              Retry
            </button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const breakdown = newCustomers != null ? (
    <div style={{ marginTop: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11.5px", color: "var(--muted)" }}>
        <span>New</span>
        <span style={{ color: "var(--text)", fontWeight: 600 }}>{newCustomers.toLocaleString()}</span>
      </div>
      <div className="bar indigo">
        <span
          style={{
            width: uniqueCustomers ? `${Math.min(100, (newCustomers / uniqueCustomers) * 100)}%` : "0%",
          }}
        />
      </div>
      {repeatRate != null ? (
        <div className="delta-note" style={{ marginTop: 8 }}>
          {(repeatRate * 100).toFixed(0)}% returning
        </div>
      ) : null}
    </div>
  ) : null;

  return (
    <SummaryKpiCard
      className={className}
      title="Unique Customers"
      subtitle={rangeLabel}
      value={displayValue}
      delta={deltaText}
      deltaDirection={deltaDirection}
      compareLabel={compare ? "vs previous period" : undefined}
    >
      {breakdown}
    </SummaryKpiCard>
  );
}
