"use client";

import { useCurrency } from "@/contexts/CurrencyContext";
import { useState } from "react";

const CURRENCY_LABELS: Record<string, string> = {
  EUR: "€ EUR",
  USD: "$ USD",
  GBP: "£ GBP",
};

export function CurrencySwitcher() {
  const ctx = useCurrency();
  const [open, setOpen] = useState(false);

  if (!ctx?.multiCurrencyEnabled || ctx.supportedCurrencies.length <= 1) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 px-2 py-1.5 rounded text-white/90 hover:text-white text-sm border border-white/20"
        aria-label="Select currency"
      >
        {CURRENCY_LABELS[ctx.currency] ?? ctx.currency}
        <span className="text-xs">▼</span>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" aria-hidden onClick={() => setOpen(false)} />
          <ul className="absolute right-0 top-full mt-1 py-1 bg-slate-800 border border-white/10 rounded shadow-lg z-20 min-w-[100px]">
            {ctx.supportedCurrencies.map((code) => (
              <li key={code}>
                <button
                  type="button"
                  onClick={() => {
                    ctx.setCurrency(code);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-sm ${ctx.currency === code ? "text-white font-medium" : "text-white/80 hover:text-white"}`}
                >
                  {CURRENCY_LABELS[code] ?? code}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
