"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import KpiCardSkeleton from "@/bo/ui/KpiCardSkeleton";
import { BoKpiCard } from "./BoKpiCard";
import { getOrdersSummary } from "@/bo/lib/metrics";
import { useDashboardRange } from "./DashboardRangeContext";

type Props = { className?: string };

const COUNTRY_NAMES: Record<string, string> = {
  US: "United States",
  AU: "Australia",
  JP: "Japan",
  CA: "Canada",
  NZ: "New Zealand",
  GB: "United Kingdom",
  DE: "Germany",
  FR: "France",
};

function countryCode(country: string): string {
  const trimmed = country.trim();
  if (trimmed.length <= 3) return trimmed.toUpperCase();
  return trimmed.slice(0, 2).toUpperCase();
}

function countryLabel(country: string): string {
  const code = countryCode(country);
  return COUNTRY_NAMES[code] ?? country;
}

export default function KpiTopShippingCountries({ className }: Props) {
  const { range, options } = useDashboardRange();
  const [countries, setCountries] = useState<Array<{ country: string; orders: number }>>([]);
  const [totalOrders, setTotalOrders] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const rangeLabel = useMemo(
    () => options.find((o) => o.key === range)?.label ?? range,
    [options, range]
  );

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
    return <KpiCardSkeleton className={className} />;
  }

  if (error && countries.length === 0) {
    return (
      <BoKpiCard className={className} title="Top Shipping Regions" subtitle={`By orders · ${rangeLabel}`}>
        <p className="card-sub">Failed to load</p>
        <button type="button" onClick={refetch} className="link-mono">
          Retry
        </button>
      </BoKpiCard>
    );
  }

  return (
    <BoKpiCard className={className} title="Top Shipping Regions" subtitle={`By orders · ${rangeLabel}`}>
      {isLoading ? (
        <p className="card-sub">Loading…</p>
      ) : error ? (
        <p className="card-sub">Failed to load</p>
      ) : countries.length === 0 ? (
        <p className="card-sub">No orders yet</p>
      ) : (
        <div className="rank" style={{ marginTop: 2 }}>
          {countries.map((c) => {
            const pct = totalOrders > 0 ? (c.orders / totalOrders) * 100 : 0;
            const code = countryCode(c.country);
            return (
              <div key={c.country} className="rank-row">
                <span className="cc">{code}</span>
                <div className="rank-name">{countryLabel(c.country)}</div>
                <div className="rank-val">{pct.toFixed(0)}%</div>
              </div>
            );
          })}
        </div>
      )}
    </BoKpiCard>
  );
}
