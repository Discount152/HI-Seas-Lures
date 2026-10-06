"use client";

import { useDashboardRange } from "./DashboardRangeContext";

export default function DashboardRangeSelector() {
  const { range, setRange, options } = useDashboardRange();

  return (
    <div className="seg" role="group" aria-label="Date range">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          className={range === o.key ? "on" : undefined}
          onClick={() => setRange(o.key as "7d" | "14d" | "30d" | "90d")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
