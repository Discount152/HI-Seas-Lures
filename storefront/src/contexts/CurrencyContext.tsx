"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { fetchConfig } from "@/lib/api";

const CURRENCY_STORAGE_KEY = "storefront_currency";

type CurrencyContextValue = {
  currency: string;
  setCurrency: (code: string) => void;
  multiCurrencyEnabled: boolean;
  supportedCurrencies: string[];
};

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState("EUR");
  const [multiCurrencyEnabled, setMultiCurrencyEnabled] = useState(false);
  const [supportedCurrencies, setSupportedCurrencies] = useState<string[]>(["EUR"]);

  useEffect(() => {
    fetchConfig()
      .then((config) => {
        const enabled = config.feature_flags?.multi_currency ?? false;
        setMultiCurrencyEnabled(enabled);
        setSupportedCurrencies(config.supported_currencies ?? ["EUR"]);
        if (enabled) {
          const stored = typeof window !== "undefined" ? localStorage.getItem(CURRENCY_STORAGE_KEY) : null;
          const defaultCur = config.default_currency ?? "EUR";
          const initial = stored && (config.supported_currencies ?? []).includes(stored) ? stored : defaultCur;
          setCurrencyState(initial);
        }
      })
      .catch(() => {});
  }, []);

  const setCurrency = useCallback((code: string) => {
    setCurrencyState(code);
    if (typeof window !== "undefined") {
      localStorage.setItem(CURRENCY_STORAGE_KEY, code);
    }
  }, []);

  const value: CurrencyContextValue = {
    currency,
    setCurrency,
    multiCurrencyEnabled,
    supportedCurrencies,
  };

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  return ctx;
}
