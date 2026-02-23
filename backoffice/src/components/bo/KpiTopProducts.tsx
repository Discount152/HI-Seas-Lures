"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";
import { getProductsSummary } from "@/lib/metrics";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useDashboardRange } from "./DashboardRangeContext";

export default function KpiTopProducts() {
  const { formatCents } = useCurrency();
  const { range } = useDashboardRange();
  const [topProducts, setTopProducts] = useState<
    Array<{ product_id: number; product_name: string; revenue_cents: number; units: number }>
  >([]);
  const [totalRevenue, setTotalRevenue] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setError(false);
    getProductsSummary({ range })
      .then(({ status, data }) => {
        if (status === 200 && data) {
          setTopProducts(data.top_by_revenue.slice(0, 5));
          setTotalRevenue(data.kpis.revenue_cents);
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

    queueMicrotask(() => {
      if (alive) {
        setIsLoading(true);
        setError(false);
      }
    });
    getProductsSummary({ range })
      .then(({ status, data }) => {
        if (!alive) return;
        if (status === 200 && data) {
          setTopProducts(data.top_by_revenue.slice(0, 5));
          setTotalRevenue(data.kpis.revenue_cents);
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

  if (isLoading && topProducts.length === 0) {
    return <KpiCardSkeleton />;
  }

  if (error && topProducts.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>Top Products by Revenue</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2 py-4">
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
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Top Products by Revenue</CardTitle>
          <Link href="/products" className="text-xs text-indigo-600 hover:text-indigo-700">
            See All
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center text-gray-500 py-6">Loading…</div>
        ) : error ? (
          <div className="text-center text-red-600 py-6">Failed to load</div>
        ) : topProducts.length === 0 ? (
          <div className="text-center text-gray-500 py-6">No products yet</div>
        ) : (
          <>
            {totalRevenue != null && (
              <div className="text-sm font-medium text-gray-900 mb-3">
                Total: {formatCents(totalRevenue)}
              </div>
            )}
            <ul className="space-y-2">
              {topProducts.map((p) => (
                <li key={p.product_id} className="flex justify-between text-sm">
                  <span className="text-gray-700 truncate max-w-[140px]" title={p.product_name}>
                    {p.product_name}
                  </span>
                  <span className="text-gray-900 font-medium shrink-0">{formatCents(p.revenue_cents)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
