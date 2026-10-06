"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";

export type DisplayCurrency = "EUR" | "USD";

const STORAGE_KEY = "bo_currency";
const FX_CACHE_KEY = "fx_eur_usd_v1";
const FX_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const FX_MAX_RETRIES = 3;
const FX_RETRY_DELAY_MS = 1000;
const FX_FALLBACK_RATE = 1.08;

function readStoredCurrency(): DisplayCurrency {
  if (typeof window === "undefined") return "EUR";
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === "USD" || raw === "EUR") return raw;
  } catch {
    // ignore
  }
  return "EUR";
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

function formatMoney(amount: number, currency: DisplayCurrency): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

type CurrencyContextValue = {
  currency: DisplayCurrency;
  setCurrency: (c: DisplayCurrency) => void;
  /** Format EUR cents for display in the selected currency */
  formatCents: (eurCents: number) => string;
  symbol: string;
  /** EUR → USD rate when currency is USD (null while loading) */
  eurToUsd: number | null;
  isLoadingFx: boolean;
  fxError: boolean;
};

const defaultValue: CurrencyContextValue = {
  currency: "EUR",
  setCurrency: () => {},
  formatCents: (c) => formatMoney(c / 100, "EUR"),
  symbol: "€",
  eurToUsd: null,
  isLoadingFx: false,
  fxError: false,
};

const CurrencyContext = React.createContext<CurrencyContextValue>(defaultValue);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<DisplayCurrency>(() => readStoredCurrency());
  const [eurToUsd, setEurToUsd] = useState<number | null>(null);
  const [isLoadingFx, setIsLoadingFx] = useState(false);
  const [fxError, setFxError] = useState(false);

  const setCurrency = useCallback((c: DisplayCurrency) => {
    setCurrencyState(c);
    try {
      localStorage.setItem(STORAGE_KEY, c);
    } catch {
      // ignore
    }
  }, []);

  // Fetch EUR→USD when display currency is USD
  useEffect(() => {
    if (currency !== "USD") {
      setEurToUsd(null);
      setFxError(false);
      return;
    }
    const cached = readCachedFxRate();
    if (cached) {
      setEurToUsd(cached.rate);
      return;
    }
    let alive = true;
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

  const formatCents = useCallback(
    (eurCents: number) => {
      const eur = eurCents / 100;
      if (currency === "EUR") return formatMoney(eur, "EUR");
      const rate = eurToUsd ?? FX_FALLBACK_RATE;
      return formatMoney(eur * rate, "USD");
    },
    [currency, eurToUsd]
  );

  const symbol = currency === "EUR" ? "€" : "$";

  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency,
      setCurrency,
      formatCents,
      symbol,
      eurToUsd,
      isLoadingFx,
      fxError,
    }),
    [currency, setCurrency, formatCents, symbol, eurToUsd, isLoadingFx, fxError]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const ctx = React.useContext(CurrencyContext);
  return ctx ?? defaultValue;
}
