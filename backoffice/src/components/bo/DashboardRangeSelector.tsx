"use client";

import { useDashboardRange } from "./DashboardRangeContext";

export default function DashboardRangeSelector() {
  const { range, setRange, options, compare, setCompare } = useDashboardRange();
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-600">Range:</span>
        <select
          value={range}
          onChange={(e) => setRange(e.target.value as "7d" | "14d" | "30d" | "90d")}
          className="text-sm border border-gray-300 rounded px-2 py-1 bg-white text-gray-700"
          aria-label="Dashboard date range"
        >
          {options.map((o) => (
            <option key={o.key} value={o.key}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
        <input
          type="checkbox"
          checked={compare}
          onChange={(e) => setCompare(e.target.checked)}
          className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          aria-label="Compare to previous period"
        />
        Compare to previous period
      </label>
    </div>
  );
}
