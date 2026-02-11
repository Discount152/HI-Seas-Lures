"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getFulfilledOrdersWeekCompare } from "@/lib/metrics";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";

export default function KpiFulfilledOrdersThisWeek() {
  const [current, setCurrent] = useState<number | null>(null);
  const [previous, setPrevious] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setError(false);
    getFulfilledOrdersWeekCompare()
      .then(({ status, data }) => {
        if (status === 200 && data) {
          setCurrent(data.current_week_fulfilled_orders);
          setPrevious(data.previous_week_fulfilled_orders);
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
  }, []);

  useEffect(() => {
    let alive = true;
    setIsLoading(true);
    setError(false);
    getFulfilledOrdersWeekCompare()
      .then(({ status, data }) => {
        if (!alive) return;
        if (status === 200 && data) {
          setCurrent(data.current_week_fulfilled_orders);
          setPrevious(data.previous_week_fulfilled_orders);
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
    return () => { alive = false; };
  }, []);

  const delta = useMemo(() => {
    if (current == null || previous == null) return null;
    if (previous === 0) return null; // Avoid division by zero
    return (current - previous) / previous;
  }, [current, previous]);

  const deltaText = useMemo(() => {
    if (delta == null) return "—";
    const pct = Math.abs(delta) * 100;
    const sign = delta >= 0 ? "+" : "-";
    return `${sign}${pct.toFixed(2)}%`;
  }, [delta]);

  const deltaClass = useMemo(() => {
    if (delta == null) return "text-gray-500";
    return delta >= 0 ? "text-green-600" : "text-red-600";
  }, [delta]);

  const valueText = useMemo(() => {
    if (current == null) return "—";
    return current.toLocaleString();
  }, [current]);

  if (isLoading && current == null) {
    return <KpiCardSkeleton />;
  }

  if (error && current == null) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Orders Fulfilled This Week</CardTitle>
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
      <div className="absolute top-3 right-3 text-xs font-medium text-gray-400">[2]</div>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Orders Fulfilled This Week</CardTitle>
          <div className="h-8 w-8 rounded bg-gray-100 flex items-center justify-center relative">
            {isLoading && (
              <span className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded">
                <svg className="animate-spin h-3 w-3 text-gray-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </span>
            )}
            {!isLoading && (
              <svg className="h-4 w-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-gray-900">
          {valueText}
          {error && (
            <span className="ml-2 text-xs font-normal text-red-600" title="Failed to load orders data">
              ⚠
            </span>
          )}
        </div>
        <div className="mt-2 flex items-center gap-1 text-sm">
          <span className={deltaClass}>{deltaText}</span>
          <span className="text-gray-500">vs last week</span>
        </div>
      </CardContent>
    </Card>
  );
}
