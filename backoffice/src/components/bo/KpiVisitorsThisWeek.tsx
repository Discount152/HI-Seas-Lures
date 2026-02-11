"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getVisitorsWeekCompare } from "@/lib/metrics";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";

export default function KpiVisitorsThisWeek() {
  const [current, setCurrent] = useState<number | null>(null);
  const [previous, setPrevious] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setHasError(false);
    getVisitorsWeekCompare()
      .then(({ status, data }) => {
        if (status === 200 && data) {
          setCurrent(data.current_week_visitors);
          setPrevious(data.previous_week_visitors);
          setHasError(false);
        } else {
          setHasError(true);
        }
      })
      .catch(() => setHasError(true))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    let alive = true;
    setIsLoading(true);
    setHasError(false);

    getVisitorsWeekCompare()
      .then(({ status, data }) => {
        if (!alive) return;
        if (status === 200 && data) {
          setCurrent(data.current_week_visitors);
          setPrevious(data.previous_week_visitors);
        } else {
          setHasError(true);
        }
      })
      .catch(() => {
        if (!alive) return;
        setHasError(true);
      })
      .finally(() => {
        if (!alive) return;
        setIsLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  const delta = useMemo(() => {
    if (current == null || previous == null) return null;
    if (previous === 0) return null;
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

  if (hasError && current == null) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Total Visitors</CardTitle>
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
      <div className="absolute top-3 right-3 text-xs font-medium text-gray-400">[3]</div>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Total Visitors</CardTitle>
          <div className="h-8 w-8 rounded bg-gray-100 flex items-center justify-center">
            <svg className="h-4 w-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-gray-900">{valueText}</div>
        <div className="mt-2 flex items-center gap-1 text-sm">
          <span className={deltaClass}>{deltaText}</span>
          <span className="text-gray-500">vs last week</span>
        </div>
      </CardContent>
    </Card>
  );
}
