"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";
import { getOrdersSummary } from "@/lib/metrics";
import { useDashboardRange } from "./DashboardRangeContext";

export default function KpiTopShippingCountries() {
  const { range } = useDashboardRange();
  const [countries, setCountries] = useState<Array<{ country: string; orders: number }>>([]);
  const [totalOrders, setTotalOrders] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setError(false);
    getOrdersSummary({ range, status: "paid" })
      .then(({ status, data }) => {
        if (status === 200 && data) {
          setCountries(data.top_shipping_countries?.slice(0, 5) ?? []);
          setTotalOrders(data.kpis.orders_paid);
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
    getOrdersSummary({ range, status: "paid" })
      .then(({ status, data }) => {
        if (!alive) return;
        if (status === 200 && data) {
          setCountries(data.top_shipping_countries?.slice(0, 5) ?? []);
          setTotalOrders(data.kpis.orders_paid);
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

  if (isLoading && countries.length === 0) {
    return <KpiCardSkeleton />;
  }

  if (error && countries.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Top Shipping Countries</CardTitle>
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
          <CardTitle>Top Shipping Countries</CardTitle>
          <Link href="/orders" className="text-xs text-indigo-600 hover:text-indigo-700">
            See Orders
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center text-gray-500 py-6">Loading…</div>
        ) : error ? (
          <div className="text-center text-red-600 py-6">Failed to load</div>
        ) : countries.length === 0 ? (
          <div className="text-center text-gray-500 py-6">No orders yet</div>
        ) : (
          <div className="space-y-3">
            {countries.map((c) => {
              const pct = totalOrders > 0 ? (c.orders / totalOrders) * 100 : 0;
              return (
                <div key={c.country}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">{c.country}</span>
                    <span className="text-gray-900 font-medium">
                      {c.orders.toLocaleString()} ({pct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-500"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
