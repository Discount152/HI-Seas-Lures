"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import KpiCardSkeleton from "@/bo/ui/KpiCardSkeleton";
import { BoKpiCard } from "./BoKpiCard";
import { getDiscountsSummary } from "@/bo/lib/metrics";
import { useCurrency } from "@/bo/contexts/CurrencyContext";
import { useDashboardRange } from "./DashboardRangeContext";

type Props = { className?: string };

type DiscountCodeRow = { code: string; amount_cents: number };

export default function KpiDiscounts({ className }: Props) {
  const { formatCents } = useCurrency();
  const { range, options } = useDashboardRange();
  const [discountedOrders, setDiscountedOrders] = useState<number | null>(null);
  const [totalDiscount, setTotalDiscount] = useState<number | null>(null);
  const [discountedRevenue, setDiscountedRevenue] = useState<number | null>(null);
  const [topCodes, setTopCodes] = useState<DiscountCodeRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const rangeLabel = useMemo(
    () => options.find((o) => o.key === range)?.label ?? range,
    [options, range]
  );

  const refetch = useCallback(() => {
    setIsLoading(true);
    setError(false);
    getDiscountsSummary({ range })
      .then(({ status, data }) => {
        if (status === 200 && data) {
          setDiscountedOrders(data.kpis.discounted_orders_count);
          setTotalDiscount(data.kpis.total_discount_cents);
          setDiscountedRevenue(data.kpis.discounted_revenue_cents);
          const codes = (data as { top_codes?: DiscountCodeRow[] }).top_codes;
          setTopCodes(Array.isArray(codes) ? codes.slice(0, 3) : []);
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
          const codes = (data as { top_codes?: DiscountCodeRow[] }).top_codes;
          setTopCodes(Array.isArray(codes) ? codes.slice(0, 3) : []);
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

  const shareNote = useMemo(() => {
    if (discountedRevenue == null || totalDiscount == null || discountedRevenue === 0) return null;
    const gross = discountedRevenue + totalDiscount;
    if (gross <= 0) return null;
    return `${((totalDiscount / gross) * 100).toFixed(1)}% of gross sales`;
  }, [discountedRevenue, totalDiscount]);

  if (isLoading && discountedOrders == null && totalDiscount == null) {
    return <KpiCardSkeleton className={className} />;
  }

  if (error && discountedOrders == null && totalDiscount == null) {
    return (
      <BoKpiCard className={className} title="Discount Usage" subtitle={rangeLabel}>
        <p className="card-sub">Failed to load</p>
        <button type="button" onClick={refetch} className="link-mono">
          Retry
        </button>
      </BoKpiCard>
    );
  }

  return (
    <BoKpiCard className={className} title="Discount Usage" subtitle={rangeLabel}>
      <div className="kpi-value">
        {isLoading ? "…" : error ? "—" : totalDiscount != null ? formatCents(totalDiscount) : "—"}
      </div>
      {shareNote ? (
        <div className="kpi-row">
          <span className="delta-note">{shareNote}</span>
        </div>
      ) : null}

      {topCodes.length > 0 ? (
        <div className="rank" style={{ marginTop: 12 }}>
          {topCodes.map((row) => (
            <div key={row.code} className="rank-row" style={{ padding: "7px 0" }}>
              <div className="rank-name" style={{ fontWeight: 600 }}>
                {row.code}
              </div>
              <div className="rank-val">{formatCents(row.amount_cents)}</div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="drow" style={{ marginTop: 12 }}>
            <span className="card-sub">Discounted orders</span>
            <span className="rank-val">
              {isLoading ? "…" : error ? "—" : discountedOrders?.toLocaleString() ?? "—"}
            </span>
          </div>
          <div className="bar">
            <span style={{ width: isLoading || error ? "0%" : "100%" }} />
          </div>
          <div className="drow">
            <span className="card-sub">Discounted revenue</span>
            <span className="rank-val">
              {isLoading ? "…" : error ? "—" : discountedRevenue != null ? formatCents(discountedRevenue) : "—"}
            </span>
          </div>
          <div className="bar">
            <span style={{ width: isLoading || error ? "0%" : "72%", opacity: 0.7 }} />
          </div>
        </>
      )}
    </BoKpiCard>
  );
}
