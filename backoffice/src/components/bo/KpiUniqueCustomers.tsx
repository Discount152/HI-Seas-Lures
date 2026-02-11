"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";
import { getCustomersSummary } from "@/lib/metrics";
import { useDashboardRange } from "./DashboardRangeContext";
import type { DashboardRangeKey } from "./DashboardRangeContext";

function rangeToDateParams(range: DashboardRangeKey): { date_from: string; date_to: string } {
  const now = new Date();
  const to = now.toISOString().split("T")[0];
  const from = new Date(now);
  if (range === "7d") from.setDate(from.getDate() - 7);
  else if (range === "30d") from.setDate(from.getDate() - 30);
  else from.setDate(from.getDate() - 90);
  return { date_from: from.toISOString().split("T")[0], date_to: to };
}

export default function KpiUniqueCustomers() {
  const { range } = useDashboardRange();
  const [uniqueCustomers, setUniqueCustomers] = useState<number | null>(null);
  const [newCustomers, setNewCustomers] = useState<number | null>(null);
  const [returningCustomers, setReturningCustomers] = useState<number | null>(null);
  const [repeatRate, setRepeatRate] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const refetch = useCallback(() => {
    const { date_from, date_to } = rangeToDateParams(range);
    setIsLoading(true);
    setError(false);
    getCustomersSummary({ date_from, date_to })
      .then(({ status, data }) => {
        if (status === 200 && data) {
          setUniqueCustomers(data.kpis.unique_customers);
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
  }, [range]);

  useEffect(() => {
    let alive = true;
    const { date_from, date_to } = rangeToDateParams(range);

    setIsLoading(true);
    setError(false);

    getCustomersSummary({ date_from, date_to })
      .then(({ status, data }) => {
        if (!alive) return;
        if (status === 200 && data) {
          setUniqueCustomers(data.kpis.unique_customers);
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
  }, [range]);

  const displayValue = useMemo(() => {
    if (uniqueCustomers == null) return "—";
    return uniqueCustomers.toLocaleString();
  }, [uniqueCustomers]);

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

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Unique Customers</CardTitle>
          <Link href="/customers" className="text-xs text-indigo-600 hover:text-indigo-700">
            See All
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-gray-900">{displayValue}</div>
        <div className="mt-4 space-y-3">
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
      </CardContent>
    </Card>
  );
}
