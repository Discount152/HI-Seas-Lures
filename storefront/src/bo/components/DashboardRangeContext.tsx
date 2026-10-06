"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

export type DashboardRangeKey = "7d" | "14d" | "30d" | "90d";

const RANGE_OPTIONS: Array<{ key: DashboardRangeKey; label: string }> = [
  { key: "7d", label: "Last 7 days" },
  { key: "14d", label: "Last 14 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "90d", label: "Last 90 days" },
];

type DashboardRangeContextValue = {
  range: DashboardRangeKey;
  setRange: (r: DashboardRangeKey) => void;
  options: typeof RANGE_OPTIONS;
  compare: boolean;
  setCompare: (value: boolean) => void;
};

const DashboardRangeContext = createContext<DashboardRangeContextValue | null>(null);

export function DashboardRangeProvider({ children }: { children: ReactNode }) {
  const [range, setRangeState] = useState<DashboardRangeKey>("30d");
  const [compare, setCompareState] = useState(true);
  const setRange = useCallback((r: DashboardRangeKey) => setRangeState(r), []);
  const setCompare = useCallback((value: boolean) => setCompareState(value), []);
  return (
    <DashboardRangeContext.Provider value={{ range, setRange, options: RANGE_OPTIONS, compare, setCompare }}>
      {children}
    </DashboardRangeContext.Provider>
  );
}

export function useDashboardRange(): DashboardRangeContextValue {
  const ctx = useContext(DashboardRangeContext);
  if (!ctx) {
    return {
      range: "30d",
      setRange: () => {},
      options: RANGE_OPTIONS,
      compare: true,
      setCompare: () => {},
    };
  }
  return ctx;
}
