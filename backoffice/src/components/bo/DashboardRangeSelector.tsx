"use client";

import { useDashboardRange } from "./DashboardRangeContext";

export default function DashboardRangeSelector() {
  const { range, setRange, options, compare, setCompare } = useDashboardRange();

  return (
    <div className="head-actions flex-wrap">
      <div className="seg" role="group" aria-label="Dashboard date range">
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
      <label className="check">
        <input
          type="checkbox"
          checked={compare}
          onChange={(e) => setCompare(e.target.checked)}
          aria-label="Compare to previous period"
        />
        Compare to previous period
      </label>
    </div>
  );
}
