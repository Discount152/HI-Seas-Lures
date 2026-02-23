"use client";

import { useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";
import { SummaryKpiCard } from "./SummaryKpiCard";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { getOrdersSummary } from "@/lib/metrics";
import { useBoFetch } from "@/lib/useBoFetch";
import { useDashboardRange } from "./DashboardRangeContext";
import { useCurrency } from "@/contexts/CurrencyContext";

export default function KpiNetSales() {
  const { range, options, compare } = useDashboardRange();
  const { currency, setCurrency, formatCents, symbol, isLoadingFx, fxError } = useCurrency();

  const fetcher = useCallback(
    () => getOrdersSummary({ range, compare, status: "paid" }),
    [range, compare]
  );
  const { data: summary, isLoading, error, refetch } = useBoFetch({ fetcher });

  const rangeLabel = useMemo(
    () => options.find((o) => o.key === range)?.label ?? range,
    [options, range]
  );

  const currentEurCents = summary?.kpis.net_merch_sales_cents ?? null;
  const prevEurCents = summary?.compare?.net_merch_sales_cents ?? null;

  const displayValue = useMemo(() => {
    if (currentEurCents == null) return "…";
    return formatCents(currentEurCents);
  }, [currentEurCents, formatCents]);

  const delta = useMemo(() => {
    if (currentEurCents == null || prevEurCents == null) return null;
    if (prevEurCents === 0) return null;
    return (currentEurCents - prevEurCents) / prevEurCents;
  }, [currentEurCents, prevEurCents]);

  const deltaText = useMemo(() => {
    if (delta == null) return "—";
    const pct = Math.abs(delta) * 100;
    const sign = delta >= 0 ? "+" : "-";
    return `${sign}${pct.toFixed(1)}%`;
  }, [delta]);

  const deltaClass = useMemo(() => {
    if (delta == null) return "text-gray-500";
    return delta >= 0 ? "text-green-600" : "text-red-600";
  }, [delta]);

  if (isLoading && currentEurCents == null) {
    return <KpiCardSkeleton />;
  }

  if (error && currentEurCents == null) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Net Merchandise Sales</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            <span className="text-sm text-red-600">Failed to load</span>
            <button
              type="button"
              onClick={() => refetch()}
              className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
            >
              Retry
            </button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <SummaryKpiCard
      title="Net Merchandise Sales"
      subtitle={rangeLabel}
      value={displayValue}
      delta={compare && summary?.compare != null ? deltaText : null}
      deltaClassName={deltaClass}
      compareLabel={compare ? "vs previous period" : undefined}
      headerAction={
        <div className="relative z-20">
          <Dropdown
            align="right"
            button={({ toggle }) => (
              <button
                type="button"
                onClick={toggle}
                className="h-8 w-8 rounded bg-orange-100 flex items-center justify-center relative"
                aria-label="Select currency"
              >
                <span className="text-orange-600 text-xs">{symbol}</span>
                {(isLoading || isLoadingFx) && (
                  <span className="absolute inset-0 flex items-center justify-center bg-orange-100 rounded">
                    <svg className="animate-spin h-3 w-3 text-orange-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                  </span>
                )}
              </button>
            )}
          >
            {({ close }) => (
              <>
                <DropdownItem onClick={() => { setCurrency("USD"); close(); }}>USD ($)</DropdownItem>
                <DropdownItem onClick={() => { setCurrency("EUR"); close(); }}>EUR (€)</DropdownItem>
              </>
            )}
          </Dropdown>
        </div>
      }
      valueSuffix={
        fxError && currency === "USD" ? (
          <span className="ml-2 text-xs font-normal text-amber-600" title="Using fallback exchange rate">*</span>
        ) : undefined
      }
    />
  );
}
