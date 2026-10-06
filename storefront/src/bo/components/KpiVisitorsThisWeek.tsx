"use client";

import { useCallback, useMemo } from "react";
import { Eye } from "lucide-react";
import KpiCardSkeleton from "@/bo/ui/KpiCardSkeleton";
import { SummaryKpiCard, SparkLine } from "./SummaryKpiCard";
import { BoKpiCard, ChipIcon } from "./BoKpiCard";
import { getVisitorsRangeCompare } from "@/bo/lib/metrics";
import { useBoFetch } from "@/bo/lib/useBoFetch";
import { useDashboardRange } from "./DashboardRangeContext";

type Props = { className?: string };

function deltaDirection(delta: number | null): "up" | "down" | "neutral" {
  if (delta == null || delta === 0) return "neutral";
  return delta > 0 ? "up" : "down";
}

export default function KpiVisitorsThisWeek({ className }: Props) {
  const { range, options, compare } = useDashboardRange();
  const fetcher = useCallback(
    () => getVisitorsRangeCompare({ range, compare }),
    [range, compare]
  );
  const { data, isLoading, error, refetch } = useBoFetch({ fetcher });

  const rangeLabel = useMemo(
    () => options.find((o) => o.key === range)?.label ?? range,
    [options, range]
  );

  const visitors = data?.visitors ?? null;
  const prevVisitors = data?.compare?.visitors ?? null;

  const delta = useMemo(() => {
    if (visitors == null || prevVisitors == null) return null;
    if (prevVisitors === 0) return null;
    return (visitors - prevVisitors) / prevVisitors;
  }, [visitors, prevVisitors]);

  const deltaText = useMemo(() => {
    if (delta == null) return null;
    const pct = Math.abs(delta) * 100;
    const sign = delta >= 0 ? "+" : "-";
    return `${sign}${pct.toFixed(1)}%`;
  }, [delta]);

  const valueText = useMemo(() => {
    if (visitors == null) return "—";
    return visitors.toLocaleString();
  }, [visitors]);

  if (isLoading && visitors == null) {
    return <KpiCardSkeleton className={className} />;
  }

  if (error && visitors == null) {
    return (
      <BoKpiCard className={className} title="Visitors">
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
      title="Visitors"
      subtitle={rangeLabel}
      value={valueText}
      delta={compare && data?.compare != null ? deltaText : null}
      deltaDirection={deltaDirection(delta)}
      compareLabel={compare ? "vs previous period" : undefined}
      headerAction={
        <ChipIcon tint="teal">
          <Eye size={16} strokeWidth={1.9} />
        </ChipIcon>
      }
      sparkline={<SparkLine stroke="#94a3b8" fill={false} />}
    />
  );
}
