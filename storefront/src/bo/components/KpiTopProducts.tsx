"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import KpiCardSkeleton from "@/bo/ui/KpiCardSkeleton";
import { BoKpiCard } from "./BoKpiCard";
import { getProductsSummary } from "@/bo/lib/metrics";
import { useCurrency } from "@/bo/contexts/CurrencyContext";
import { useDashboardRange } from "./DashboardRangeContext";

type Props = { className?: string };

const PRODUCT_THUMB = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
    <path d="m6 9 4 4 8-9" />
    <path d="M4 15c4 3 10 3 14 0" />
  </svg>
);

export default function KpiTopProducts({ className }: Props) {
  const { formatCents } = useCurrency();
  const { range, options } = useDashboardRange();
  const [topProducts, setTopProducts] = useState<
    Array<{ product_id: number; product_name: string; revenue_cents: number; units: number }>
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const rangeLabel = useMemo(
    () => options.find((o) => o.key === range)?.label ?? range,
    [options, range]
  );

  const refetch = useCallback(() => {
    setIsLoading(true);
    setError(false);
    getProductsSummary({ range })
      .then(({ status, data }) => {
        if (status === 200 && data) {
          setTopProducts(data.top_by_revenue.slice(0, 6));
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
          setTopProducts(data.top_by_revenue.slice(0, 6));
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
    return <KpiCardSkeleton className={className} />;
  }

  if (error && topProducts.length === 0) {
    return (
      <BoKpiCard className={className} title="Top Products" subtitle={`By revenue · ${rangeLabel}`}>
        <p className="card-sub">Failed to load</p>
        <button type="button" onClick={refetch} className="link-mono">
          Retry
        </button>
      </BoKpiCard>
    );
  }

  return (
    <BoKpiCard className={className} title="Top Products" subtitle={`By revenue · ${rangeLabel}`}>
      {isLoading ? (
        <p className="card-sub">Loading…</p>
      ) : error ? (
        <p className="card-sub">Failed to load</p>
      ) : topProducts.length === 0 ? (
        <p className="card-sub">No products yet</p>
      ) : (
        <div className="rank">
          {topProducts.map((p) => (
            <div key={p.product_id} className="rank-row">
              <div className="rank-thumb">{PRODUCT_THUMB}</div>
              <div style={{ minWidth: 0 }}>
                <div className="rank-name" title={p.product_name}>
                  {p.product_name}
                </div>
                <div className="rank-meta">{p.units.toLocaleString()} sold</div>
              </div>
              <div className="rank-val">{formatCents(p.revenue_cents)}</div>
            </div>
          ))}
        </div>
      )}
    </BoKpiCard>
  );
}
