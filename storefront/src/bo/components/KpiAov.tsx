"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CreditCard } from "lucide-react";
import KpiCardSkeleton from "@/bo/ui/KpiCardSkeleton";
import { SummaryKpiCard } from "./SummaryKpiCard";
import { BoKpiCard, ChipIcon } from "./BoKpiCard";
import { getOrdersSummary, getProductsSummary } from "@/bo/lib/metrics";
import { useCurrency } from "@/bo/contexts/CurrencyContext";
import { useBoFetch } from "@/bo/lib/useBoFetch";
import { useDashboardRange } from "./DashboardRangeContext";

type Props = { className?: string };

function deltaDirection(delta: number | null): "up" | "down" | "neutral" {
  if (delta == null || delta === 0) return "neutral";
  return delta > 0 ? "up" : "down";
}

export default function KpiAov({ className }: Props) {
  const { formatCents } = useCurrency();
  const { range, options, compare } = useDashboardRange();
  const [unitsSold, setUnitsSold] = useState<number | null>(null);

  const fetcher = useCallback(
    () => getOrdersSummary({ range, compare, status: "paid" }),
    [range, compare]
  );
  const { data, isLoading, error, refetch } = useBoFetch({ fetcher });

  const aovCents = data?.kpis.aov_cents ?? null;
  const ordersPaid = data?.kpis.orders_paid ?? null;

  const rangeLabel = useMemo(
    () => options.find((o) => o.key === range)?.label ?? range,
    [options, range]
  );

  useEffect(() => {
    let alive = true;
    getProductsSummary({ range }).then(({ status, data: products }) => {
      if (!alive) return;
      if (status === 200 && products) {
        setUnitsSold(products.kpis.units_sold);
      }
    });
    return () => {
      alive = false;
    };
  }, [range]);

  const prevAovCents = useMemo(() => {
    const c = data?.compare;
    if (!c || c.orders_paid === 0) return null;
    return Math.round(c.net_merch_sales_cents / c.orders_paid);
  }, [data?.compare]);

  const delta = useMemo(() => {
    if (aovCents == null || prevAovCents == null) return null;
    if (prevAovCents === 0) return null;
    return (aovCents - prevAovCents) / prevAovCents;
  }, [aovCents, prevAovCents]);

  const deltaText = useMemo(() => {
    if (delta == null) return null;
    const pct = Math.abs(delta) * 100;
    const sign = delta >= 0 ? "+" : "-";
    return `${sign}${pct.toFixed(1)}%`;
  }, [delta]);

  const displayValue = useMemo(() => {
    if (aovCents == null) return "—";
    return formatCents(aovCents);
  }, [aovCents, formatCents]);

  const itemsPerOrder = useMemo(() => {
    if (unitsSold == null || ordersPaid == null || ordersPaid === 0) return null;
    return unitsSold / ordersPaid;
  }, [unitsSold, ordersPaid]);

  const compareLabel = useMemo(() => {
    if (ordersPaid != null && ordersPaid > 0) {
      return `${ordersPaid.toLocaleString()} orders`;
    }
    return compare ? "vs previous period" : undefined;
  }, [ordersPaid, compare]);

  if (isLoading && aovCents == null) {
    return <KpiCardSkeleton className={className} />;
  }

  if (error && aovCents == null) {
    return (
      <BoKpiCard className={className} title="Average Order Value">
        <p className="card-sub">Failed to load</p>
        <button type="button" onClick={refetch} className="link-mono">
          Retry
        </button>
      </BoKpiCard>
    );
  }

  return (
    <SummaryKpiCard
      className={className}
      title="Average Order Value"
      subtitle={rangeLabel}
      value={displayValue}
      delta={compare && data?.compare != null ? deltaText : null}
      deltaDirection={deltaDirection(delta)}
      compareLabel={compareLabel}
      headerAction={
        <ChipIcon tint="amber">
          <CreditCard size={16} strokeWidth={1.9} />
        </ChipIcon>
      }
    >
      {itemsPerOrder != null ? (
        <div className="spark" style={{ height: "auto", marginTop: 16 }}>
          <div className="drow">
            <span className="card-sub">Items / order</span>
            <span className="rank-val">{itemsPerOrder.toFixed(1)}</span>
          </div>
          <div className="bar">
            <span style={{ width: `${Math.min(100, (itemsPerOrder / 5) * 100)}%` }} />
          </div>
        </div>
      ) : null}
    </SummaryKpiCard>
  );
}
