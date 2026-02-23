"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { useCurrency } from "@/contexts/CurrencyContext";

const FALLBACK_EUR_TO_USD = 1.08;

interface KpiTotalSalesProps {
  baseTotalSalesUsd?: number;
}

function formatMoney(amount: number, currency: "USD" | "EUR"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(amount);
}

export default function KpiTotalSales({ baseTotalSalesUsd = 983_410 }: KpiTotalSalesProps) {
  const { currency, setCurrency, symbol, eurToUsd, isLoadingFx, fxError } = useCurrency();

  const displayValue = useMemo(() => {
    if (currency === "USD") return formatMoney(baseTotalSalesUsd, "USD");
    const rate = eurToUsd ?? FALLBACK_EUR_TO_USD;
    const eurAmount = baseTotalSalesUsd / rate;
    return formatMoney(eurAmount, "EUR");
  }, [currency, eurToUsd, baseTotalSalesUsd]);

  return (
    <Card>
      <div className="absolute top-3 right-3 text-xs font-medium text-gray-400">[1]</div>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Total Sales</CardTitle>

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
                {isLoadingFx && (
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
                <DropdownItem onClick={() => { setCurrency("USD"); close(); }}>USD ($)</DropdownItem>
                <DropdownItem onClick={() => { setCurrency("EUR"); close(); }}>EUR (€)</DropdownItem>
              </>
            )}
          </Dropdown>
        </div>
      </CardHeader>

      <CardContent>
        <div className="text-2xl font-bold text-gray-900">
          {displayValue}
          {fxError && currency === "EUR" && (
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
