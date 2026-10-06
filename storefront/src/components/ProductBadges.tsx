"use client";

import { useCopy } from "@/hooks/useCopy";

const outOfStockClasses =
  "rounded-full bg-red-100 border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600";
const limitedClasses =
  "rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold uppercase text-white shadow-lg";

/** Shared "Out of stock" badge for product cards and PDP. Parent positions it (e.g. absolute left-3 top-3). */
export function OutOfStockBadge({ className }: { className?: string }) {
  const label = useCopy("home.product.out_of_stock", "Out of stock");
  return <span className={className ?? outOfStockClasses}>{label}</span>;
}

/** Shared "Limited" badge for limited-drop products. Shown even when out of stock. Parent positions it. */
export function LimitedBadge({ className }: { className?: string }) {
  const label = useCopy("home.product.limited_badge", "Limited");
  return <span className={className ?? limitedClasses}>{label}</span>;
}
