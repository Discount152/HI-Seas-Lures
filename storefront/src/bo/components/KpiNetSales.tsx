"use client";

import { useCallback, useMemo } from "react";
import { DollarSign } from "lucide-react";
import KpiCardSkeleton from "@/bo/ui/KpiCardSkeleton";
import { SummaryKpiCard, SparkLine } from "./SummaryKpiCard";
import { BoKpiCard, ChipIcon } from "./BoKpiCard";
import { Dropdown, DropdownItem } from "@/bo/ui/Dropdown";
import { getOrdersSummary } from "@/bo/lib/metrics";
import { useBoFetch } from "@/bo/lib/useBoFetch";
import { useDashboardRange } from "./DashboardRangeContext";
import { useCurrency } from "@/bo/contexts/CurrencyContext";

type Props = { className?: string };

function deltaDirection(delta: number | null): "up" | "down" | "neutral" {
  if (delta == null || delta === 0) return "neutral";
  return delta > 0 ? "up" : "down";
}

export default function KpiNetSales({ className }: Props) {
  const { range, options, compare } = useDashboardRange();
  const { currency, setCurrency, formatCents, isLoadingFx, fxError } = useCurrency();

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
    if (delta == null) return null;
    const pct = Math.abs(delta) * 100;
    const sign = delta >= 0 ? "+" : "-";
    return `${sign}${pct.toFixed(1)}%`;
  }, [delta]);

  if (isLoading && currentEurCents == null) {
    return <KpiCardSkeleton className={className} />;
  }

  if (error && currentEurCents == null) {
    return (
      <BoKpiCard className={className} title="Net Merchandise Sales">
        <p className="card-sub">Failed to load</p>
        <button type="button" onClick={() => refetch()} className="link-mono">
          Retry
        </button>
      </BoKpiCard>
    );
  }

  return (
    <SummaryKpiCard
      className={className}
      title="Net Merchandise Sales"
      subtitle={rangeLabel}
      value={displayValue}
      delta={compare && summary?.compare != null ? deltaText : null}
      deltaDirection={deltaDirection(delta)}
      compareLabel={compare ? "vs previous period" : undefined}
      headerAction={
        <Dropdown
          align="right"
          button={({ toggle }) => (
            <button type="button" onClick={toggle} aria-label="Select currency">
              <ChipIcon tint="teal">
                <DollarSign size={16} strokeWidth={1.9} />
              </ChipIcon>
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
      }
      valueSuffix={
        fxError && currency === "USD" ? (
          <span className="card-sub" title="Using fallback exchange rate"> *</span>
        ) : isLoadingFx ? (
          <span className="card-sub"> …</span>
        ) : undefined
      }
      sparkline={<SparkLine stroke="#0d9488" />}
    />
  );
}
