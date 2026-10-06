"use client";

import { useCallback, useMemo } from "react";
import { Check } from "lucide-react";
import KpiCardSkeleton from "@/bo/ui/KpiCardSkeleton";
import { SummaryKpiCard, SparkLine } from "./SummaryKpiCard";
import { BoKpiCard, ChipIcon } from "./BoKpiCard";
import { getOrdersSummary } from "@/bo/lib/metrics";
import { useBoFetch } from "@/bo/lib/useBoFetch";
import { useDashboardRange } from "./DashboardRangeContext";

type Props = { className?: string };

function deltaDirection(delta: number | null): "up" | "down" | "neutral" {
  if (delta == null || delta === 0) return "neutral";
  return delta > 0 ? "up" : "down";
}

export default function KpiFulfilledOrdersThisWeek({ className }: Props) {
  const { range, options, compare } = useDashboardRange();
  const fetcher = useCallback(
    () => getOrdersSummary({ range, compare, status: "paid" }),
    [range, compare]
  );
  const { data: summary, isLoading, error, refetch } = useBoFetch({ fetcher });

  const rangeLabel = useMemo(
    () => options.find((o) => o.key === range)?.label ?? range,
    [options, range]
  );

  const ordersPaid = summary?.kpis.orders_paid ?? null;
  const prevOrdersPaid = summary?.compare?.orders_paid ?? null;
  const pending = summary?.kpis.pending ?? null;

  const delta = useMemo(() => {
    if (ordersPaid == null || prevOrdersPaid == null) return null;
    if (prevOrdersPaid === 0) return null;
    return (ordersPaid - prevOrdersPaid) / prevOrdersPaid;
  }, [ordersPaid, prevOrdersPaid]);

  const deltaText = useMemo(() => {
    if (delta == null) return null;
    const pct = Math.abs(delta) * 100;
    const sign = delta >= 0 ? "+" : "-";
    return `${sign}${pct.toFixed(1)}%`;
  }, [delta]);

  const compareLabel = useMemo(() => {
    if (pending != null && pending > 0) {
      return `${pending.toLocaleString()} awaiting fulfilment`;
    }
    return compare ? "vs previous period" : undefined;
  }, [pending, compare]);

  const valueText = useMemo(() => {
    if (ordersPaid == null) return "—";
    return ordersPaid.toLocaleString();
  }, [ordersPaid]);

  if (isLoading && ordersPaid == null) {
    return <KpiCardSkeleton className={className} />;
  }

  if (error && ordersPaid == null) {
    return (
      <BoKpiCard className={className} title="Fulfilled Orders">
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
      title="Fulfilled Orders"
      subtitle={rangeLabel}
      value={valueText}
      delta={compare && summary?.compare != null ? deltaText : null}
      deltaDirection={deltaDirection(delta)}
      compareLabel={compareLabel}
      headerAction={
        <ChipIcon tint="indigo">
          <Check size={16} strokeWidth={1.9} />
        </ChipIcon>
      }
      sparkline={<SparkLine stroke="#2563eb" fill={false} />}
    />
  );
}
