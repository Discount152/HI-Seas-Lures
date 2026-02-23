"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";
import { getDiscountsSummary } from "@/lib/metrics";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useDashboardRange } from "./DashboardRangeContext";

export default function KpiDiscounts() {
  const { formatCents } = useCurrency();
  const { range } = useDashboardRange();
  const [discountedOrders, setDiscountedOrders] = useState<number | null>(null);
  const [totalDiscount, setTotalDiscount] = useState<number | null>(null);
  const [discountedRevenue, setDiscountedRevenue] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setError(false);
    getDiscountsSummary({ range })
      .then(({ status, data }) => {
        if (status === 200 && data) {
          setDiscountedOrders(data.kpis.discounted_orders_count);
          setTotalDiscount(data.kpis.total_discount_cents);
          setDiscountedRevenue(data.kpis.discounted_revenue_cents);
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
    getDiscountsSummary({ range })
      .then(({ status, data }) => {
        if (!alive) return;
        if (status === 200 && data) {
          setDiscountedOrders(data.kpis.discounted_orders_count);
          setTotalDiscount(data.kpis.total_discount_cents);
          setDiscountedRevenue(data.kpis.discounted_revenue_cents);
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

  if (isLoading && discountedOrders == null && totalDiscount == null) {
    return <KpiCardSkeleton />;
  }

  if (error && discountedOrders == null && totalDiscount == null) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Discounts</CardTitle>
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
          <CardTitle>Discounts</CardTitle>
          <Link href="/discounts" className="text-xs text-indigo-600 hover:text-indigo-700">
            See All
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Discounted orders</span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-900">
                {isLoading ? "…" : error ? "—" : discountedOrders?.toLocaleString() ?? "—"}
              </span>
            </div>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500"
              style={{ width: isLoading || error ? "0%" : "100%" }}
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Total discount</span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-900">
                {isLoading ? "…" : error ? "—" : totalDiscount != null ? formatCents(totalDiscount) : "—"}
              </span>
            </div>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500 opacity-70"
              style={{ width: isLoading || error ? "0%" : "100%" }}
            />
          </div>
          {discountedRevenue != null && !error && !isLoading && (
            <div className="text-xs text-gray-500">
              Discounted revenue: {formatCents(discountedRevenue)}
            </div>
          )}
        </div>
        {error && (
          <span className="text-xs text-red-600" title="Failed to load discounts">
            ⚠ Failed to load
          </span>
        )}
      </CardContent>
    </Card>
  );
}
