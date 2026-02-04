"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";

type Currency = "USD" | "EUR";

const CACHE_KEY = "fx_usd_eur_v1";
const MAX_AGE_MS = 6 * 60 * 60 * 1000;
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;
// Fallback rate: approximate USD to EUR (will be replaced by API)
const FALLBACK_RATE = 0.92;

interface KpiTotalSalesProps {
  baseTotalSalesUsd?: number;
}

async function fetchUsdToEurRate(signal?: AbortSignal): Promise<number> {
  // Frankfurter (ECB-based) — no API key required.
  const res = await fetch("https://api.frankfurter.app/latest?from=USD&to=EUR", { signal });
  if (!res.ok) throw new Error(`FX fetch failed: ${res.status}`);
  const data = (await res.json()) as { rates?: { EUR?: number } };
  const rate = data?.rates?.EUR;
  if (!rate || typeof rate !== "number") throw new Error("FX response missing EUR rate");
  return rate;
}

function readCachedRate(): { rate: number; ts: number } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { rate?: number; ts?: number };
    if (typeof parsed.rate !== "number" || typeof parsed.ts !== "number") return null;
    if (Date.now() - parsed.ts > MAX_AGE_MS) return null;
    return { rate: parsed.rate, ts: parsed.ts };
  } catch {
    return null;
  }
}

function writeCachedRate(rate: number) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ rate, ts: Date.now() }));
  } catch {
    // ignore storage failures
  }
}

function formatCurrency(amount: number, currency: Currency): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(amount);
}

function symbolFor(currency: Currency): string {
  return currency === "EUR" ? "€" : "$";
}

export default function KpiTotalSales({ baseTotalSalesUsd = 983_410 }: KpiTotalSalesProps) {
  const [currency, setCurrency] = useState<Currency>("USD");
  const [usdToEur, setUsdToEur] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const cached = readCachedRate();
    if (cached) {
      setUsdToEur(cached.rate);
      return;
    }

    // Retry logic with fallback
    let retryCount = 0;
    const ac = new AbortController();

    const attemptFetch = async () => {
      setIsLoading(true);
      setHasError(false);

      try {
        const rate = await fetchUsdToEurRate(ac.signal);
        setUsdToEur(rate);
        writeCachedRate(rate);
        setIsLoading(false);
      } catch (error) {
        if (ac.signal.aborted) return;

        retryCount++;
        if (retryCount < MAX_RETRIES) {
          // Retry after delay
          setTimeout(() => {
            if (!ac.signal.aborted) attemptFetch();
          }, RETRY_DELAY_MS * retryCount);
        } else {
          // Max retries reached, use fallback
          setUsdToEur(FALLBACK_RATE);
          setHasError(true);
          setIsLoading(false);
        }
      }
    };

    attemptFetch();

    return () => ac.abort();
  }, []);

  const displayValue = useMemo(() => {
    if (currency === "USD") return formatCurrency(baseTotalSalesUsd, "USD");
    if (usdToEur == null) {
      if (isLoading) return "…";
      return formatCurrency(Math.round(baseTotalSalesUsd * FALLBACK_RATE), "EUR");
    }
    return formatCurrency(Math.round(baseTotalSalesUsd * usdToEur), "EUR");
  }, [currency, usdToEur, baseTotalSalesUsd, isLoading]);

  return (
    <Card>
      <div className="absolute top-3 right-3 text-xs font-medium text-gray-400">[1]</div>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Total Sales</CardTitle>

          {/* Currency dropdown trigger: same size/position as existing badge */}
          <Dropdown
            align="right"
            button={({ toggle }) => (
              <button
                type="button"
                onClick={toggle}
                className="h-8 w-8 rounded bg-orange-100 flex items-center justify-center relative"
                aria-label="Select currency"
              >
                <span className="text-orange-600 text-xs">{symbolFor(currency)}</span>
                {isLoading && (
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
      </CardHeader>

      <CardContent>
        <div className="text-2xl font-bold text-gray-900">
          {displayValue}
          {hasError && currency === "EUR" && (
            <span className="ml-2 text-xs font-normal text-amber-600" title="Using fallback exchange rate">
              *
            </span>
          )}
        </div>
        <div className="mt-2 flex items-center gap-1 text-sm">
          <span className="text-green-600">+3.34%</span>
          <span className="text-gray-500">vs last week</span>
        </div>
      </CardContent>
    </Card>
  );
}
