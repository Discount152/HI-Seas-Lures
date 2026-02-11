"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import KpiCardSkeleton from "@/components/ui/KpiCardSkeleton";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { getNetSalesWeekCompare } from "@/lib/metrics";

type Currency = "USD" | "EUR";

const FX_CACHE_KEY = "fx_eur_usd_v1";
const FX_MAX_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours
const FX_MAX_RETRIES = 3;
const FX_RETRY_DELAY_MS = 1000;
const FX_FALLBACK_RATE = 1.08; // Approximate EUR to USD fallback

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
    // ignore storage failures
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
  // Default per requirement
  const [currency, setCurrency] = useState<Currency>("USD");

  // Store truth returned from backend
  const [currentEurCents, setCurrentEurCents] = useState<number | null>(null);
  const [prevEurCents, setPrevEurCents] = useState<number | null>(null);
  const [isLoadingNetSales, setIsLoadingNetSales] = useState(true);
  const [netSalesError, setNetSalesError] = useState(false);

  // FX (only needed if displaying USD)
  const [eurToUsd, setEurToUsd] = useState<number | null>(null);
  const [isLoadingFx, setIsLoadingFx] = useState(false);
  const [fxError, setFxError] = useState(false);

  const refetch = useCallback(() => {
    setIsLoadingNetSales(true);
    setNetSalesError(false);
    getNetSalesWeekCompare()
      .then(({ status, data }) => {
        if (status === 200 && data) {
          setCurrentEurCents(data.net_sales_cents);
          setPrevEurCents(data.previous_week_net_sales_cents);
          setNetSalesError(false);
        } else {
          setNetSalesError(true);
        }
        setIsLoadingNetSales(false);
      })
      .catch(() => {
        setNetSalesError(true);
        setIsLoadingNetSales(false);
      });
  }, []);

  useEffect(() => {
    let alive = true;
    setIsLoadingNetSales(true);
    setNetSalesError(false);
    getNetSalesWeekCompare()
      .then(({ status, data }) => {
        if (!alive) return;
        if (status === 200 && data) {
          setCurrentEurCents(data.net_sales_cents);
          setPrevEurCents(data.previous_week_net_sales_cents);
          setNetSalesError(false);
        } else {
          setNetSalesError(true);
        }
        setIsLoadingNetSales(false);
      })
      .catch(() => {
        if (!alive) return;
        setNetSalesError(true);
        setIsLoadingNetSales(false);
      });
    return () => { alive = false; };
  }, []);

  // FX fetch with caching and retry (only if/when USD is selected)
  useEffect(() => {
    let alive = true;
    if (currency !== "USD") {
      setEurToUsd(null);
      return;
    }

    // Check cache first
    const cached = readCachedFxRate();
    if (cached) {
      setEurToUsd(cached.rate);
      return;
    }

    // Retry logic with fallback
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
      } catch (error) {
        if (ac.signal.aborted || !alive) return;

        retryCount++;
        if (retryCount < FX_MAX_RETRIES) {
          // Retry after delay
          setTimeout(() => {
            if (!ac.signal.aborted && alive) attemptFetch();
          }, FX_RETRY_DELAY_MS * retryCount);
        } else {
          // Max retries reached, use fallback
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
    if (currentEurCents == null) {
      if (isLoadingNetSales) return "…";
      return "Error"; // Show error state
    }

    const eur = currentEurCents / 100;

    if (currency === "EUR") return formatMoney(eur, "EUR");
    if (eurToUsd == null) {
      if (isLoadingFx) return "…";
      // Use fallback if available
      return formatMoney(eur * FX_FALLBACK_RATE, "USD");
    }

    return formatMoney(eur * eurToUsd, "USD");
  }, [currency, currentEurCents, eurToUsd, isLoadingNetSales, isLoadingFx]);

  // Calculate percentage delta
  const delta = useMemo(() => {
    if (currentEurCents == null || prevEurCents == null) return null;
    if (prevEurCents === 0) return null; // Avoid division by zero
    return (currentEurCents - prevEurCents) / prevEurCents;
  }, [currentEurCents, prevEurCents]);

  const deltaText = useMemo(() => {
    if (delta == null) return "—";
    const pct = Math.abs(delta) * 100;
    const sign = delta >= 0 ? "+" : "-";
    return `${sign}${pct.toFixed(2)}%`;
  }, [delta]);

  const deltaClass = useMemo(() => {
    if (delta == null) return "text-gray-500";
    return delta >= 0 ? "text-green-600" : "text-red-600";
  }, [delta]);

  const symbol = currency === "EUR" ? "€" : "$";

  if (isLoadingNetSales && currentEurCents == null) {
    return <KpiCardSkeleton />;
  }

  if (netSalesError && currentEurCents == null) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Total Sales This Week</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            <span className="text-sm text-red-600">Failed to load</span>
            <button
              type="button"
              onClick={refetch}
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
    <Card>
      <div className="absolute top-3 right-3 text-xs font-medium text-gray-400 z-10">[1]</div>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Total Sales This Week</CardTitle>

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
                {(isLoadingNetSales || isLoadingFx) && (
                  <span className="absolute inset-0 flex items-center justify-center bg-orange-100 rounded">
                    <svg className="animate-spin h-3 w-3 text-orange-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  </span>
                )}
              </button>
            )}
          >
            {({ close }) => (
              <>
                <DropdownItem
                  onClick={() => {
                    setCurrency("USD");
                    close();
                  }}
                >
                  USD ($)
                </DropdownItem>
                <DropdownItem
                  onClick={() => {
                    setCurrency("EUR");
                    close();
                  }}
                >
                  EUR (€)
                </DropdownItem>
              </>
            )}
            </Dropdown>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="text-2xl font-bold text-gray-900">
          {displayValue}
          {(fxError && currency === "USD") && (
            <span className="ml-2 text-xs font-normal text-amber-600" title="Using fallback exchange rate">
              *
            </span>
          )}
          {netSalesError && (
            <span className="ml-2 text-xs font-normal text-red-600" title="Failed to load sales data">
              ⚠
            </span>
          )}
        </div>
        <div className="mt-2 flex items-center gap-1 text-sm">
          <span className={deltaClass}>{deltaText}</span>
          <span className="text-gray-500">vs last week</span>
        </div>
      </CardContent>
    </Card>
  );
}
