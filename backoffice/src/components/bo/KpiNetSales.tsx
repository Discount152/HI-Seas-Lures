"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";
import { SummaryKpiCard } from "./SummaryKpiCard";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { getOrdersSummary } from "@/lib/metrics";
import { useBoFetch } from "@/lib/useBoFetch";
import { useDashboardRange } from "./DashboardRangeContext";

type Currency = "USD" | "EUR";

const FX_CACHE_KEY = "fx_eur_usd_v1";
const FX_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const FX_MAX_RETRIES = 3;
const FX_RETRY_DELAY_MS = 1000;
const FX_FALLBACK_RATE = 1.08;

function formatMoney(amount: number, currency: Currency) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function readCachedFxRate(): { rate: number; ts: number } | null {
  try {
    const raw = localStorage.getItem(FX_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { rate?: number; ts?: number };
    if (typeof parsed.rate !== "number" || typeof parsed.ts !== "number") return null;
    if (Date.now() - parsed.ts > FX_MAX_AGE_MS) return null;
    return { rate: parsed.rate, ts: parsed.ts };
  } catch {
    return null;
  }
}

function writeCachedFxRate(rate: number) {
  try {
    localStorage.setItem(FX_CACHE_KEY, JSON.stringify({ rate, ts: Date.now() }));
  } catch {
    // ignore
  }
}

async function fetchEurToUsd(signal?: AbortSignal): Promise<number> {
  const res = await fetch("https://api.frankfurter.app/latest?from=EUR&to=USD", { signal });
  if (!res.ok) throw new Error("fx fetch failed");
  const data = (await res.json()) as { rates?: { USD?: number } };
  const rate = data?.rates?.USD;
  if (!rate || typeof rate !== "number") throw new Error("fx missing USD");
  return rate;
}

export default function KpiNetSales() {
  const { range, options, compare } = useDashboardRange();
  const [currency, setCurrency] = useState<Currency>("USD");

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

  const [eurToUsd, setEurToUsd] = useState<number | null>(null);
  const [isLoadingFx, setIsLoadingFx] = useState(false);
  const [fxError, setFxError] = useState(false);

  useEffect(() => {
    let alive = true;
    if (currency !== "USD") {
      setEurToUsd(null);
      return;
    }
    const cached = readCachedFxRate();
    if (cached) {
      setEurToUsd(cached.rate);
      return;
    }
    let retryCount = 0;
    const ac = new AbortController();
    const attemptFetch = async () => {
      setIsLoadingFx(true);
      setFxError(false);
      try {
        const rate = await fetchEurToUsd(ac.signal);
        if (!alive) return;
        setEurToUsd(rate);
        writeCachedFxRate(rate);
        setIsLoadingFx(false);
      } catch {
        if (ac.signal.aborted || !alive) return;
        retryCount++;
        if (retryCount < FX_MAX_RETRIES) {
          setTimeout(() => {
            if (!ac.signal.aborted && alive) attemptFetch();
          }, FX_RETRY_DELAY_MS * retryCount);
        } else {
          setEurToUsd(FX_FALLBACK_RATE);
          setFxError(true);
          setIsLoadingFx(false);
        }
      }
    };
    attemptFetch();
    return () => {
      alive = false;
      ac.abort();
    };
  }, [currency]);

  const displayValue = useMemo(() => {
    if (currentEurCents == null) return "…";
    const eur = currentEurCents / 100;
    if (currency === "EUR") return formatMoney(eur, "EUR");
    if (eurToUsd == null) return formatMoney(eur * FX_FALLBACK_RATE, "USD");
    return formatMoney(eur * eurToUsd, "USD");
  }, [currency, currentEurCents, eurToUsd]);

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

  const symbol = currency === "EUR" ? "€" : "$";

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
