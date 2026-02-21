"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";
import { getInventorySummary } from "@/lib/inventory";
import { AlertTriangle } from "lucide-react";

const LOCATION_ID = "main";

export default function KpiLowStock() {
  const [summary, setSummary] = useState<{ low_stock_count: number; negative_stock_count: number } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(false);
    const { status, data } = await getInventorySummary({ location_id: LOCATION_ID });
    if (status === 200 && data) {
      setSummary({ low_stock_count: data.low_stock_count, negative_stock_count: data.negative_stock_count });
    } else {
      setError(true);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    queueMicrotask(() => refetch());
  }, [refetch]);

  if (isLoading && summary == null) {
    return <KpiCardSkeleton />;
  }

  if (error && summary == null) {
    return (
      <Card>
        <CardHeader><CardTitle>Low stock</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-red-600">Failed to load</p>
          <button type="button" onClick={refetch} className="mt-2 text-sm text-indigo-600 hover:text-indigo-700 font-medium">Retry</button>
        </CardContent>
      </Card>
    );
  }

  const low = summary?.low_stock_count ?? 0;
  const negative = summary?.negative_stock_count ?? 0;
  const hasAlert = low > 0 || negative > 0;

  return (
    <Card className={hasAlert ? "border-amber-200 bg-amber-50/50" : undefined}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-1.5">
            {hasAlert && <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden />}
            Low stock
          </CardTitle>
          <Link href="/inventory" className="text-xs text-indigo-600 hover:text-indigo-700" aria-label="View inventory and low stock">
            View inventory
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-gray-900">{low} SKU{low !== 1 ? "s" : ""}</div>
        {negative > 0 && (
          <p className="mt-1 text-sm text-red-600">{negative} negative</p>
        )}
        {!hasAlert && <p className="mt-1 text-xs text-gray-500">No low-stock items</p>}
      </CardContent>
    </Card>
  );
}
