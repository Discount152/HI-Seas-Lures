"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import KpiCardSkeleton from "@/bo/ui/KpiCardSkeleton";
import { BoKpiCard } from "./BoKpiCard";
import { getInventoryLevels, getInventorySummary, type StockLevelItem } from "@/bo/lib/inventory";

type Props = { className?: string };

const LOCATION_ID = "main";
const MAX_ROWS = 4;

function stockPillVariant(quantity: number): "danger" | "warn" {
  return quantity <= 6 ? "danger" : "warn";
}

export default function KpiLowStock({ className }: Props) {
  const [items, setItems] = useState<StockLevelItem[]>([]);
  const [summary, setSummary] = useState<{ low_stock_count: number; negative_stock_count: number } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(false);

    const [levelsRes, summaryRes] = await Promise.all([
      getInventoryLevels({ location_id: LOCATION_ID, low_stock: true, page: 1, ordering: "quantity" }),
      getInventorySummary({ location_id: LOCATION_ID }),
    ]);

    if (summaryRes.status === 200 && summaryRes.data) {
      setSummary({
        low_stock_count: summaryRes.data.low_stock_count,
        negative_stock_count: summaryRes.data.negative_stock_count,
      });
    }

    if (levelsRes.status === 200 && levelsRes.data?.results?.length) {
      setItems(levelsRes.data.results.slice(0, MAX_ROWS));
      setError(false);
    } else if (summaryRes.status === 200 && summaryRes.data) {
      setItems([]);
      setError(false);
    } else {
      setError(true);
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    queueMicrotask(() => refetch());
  }, [refetch]);

  if (isLoading && summary == null && items.length === 0) {
    return <KpiCardSkeleton className={className} />;
  }

  if (error && summary == null && items.length === 0) {
    return (
      <BoKpiCard
        className={className}
        title="Low Stock Alerts"
        subtitle="Below reorder threshold"
        headAction={
          <Link href="/bo/inventory" className="btn btn-ghost btn-sm">
            View inventory
          </Link>
        }
      >
        <p className="card-sub">Failed to load</p>
        <button type="button" onClick={refetch} className="link-mono">
          Retry
        </button>
      </BoKpiCard>
    );
  }

  const low = summary?.low_stock_count ?? 0;
  const negative = summary?.negative_stock_count ?? 0;

  return (
    <BoKpiCard
      className={className}
      title="Low Stock Alerts"
      subtitle="Below reorder threshold"
      headAction={
        <Link href="/bo/inventory" className="btn btn-ghost btn-sm" aria-label="View inventory and low stock">
          View inventory
        </Link>
      }
    >
      {items.length > 0 ? (
        items.map((item) => {
          const qty = item.available_quantity;
          const pillClass = stockPillVariant(qty);
          return (
            <div key={item.product.id} className="stock-row">
              <div>
                <div className="stock-name">{item.product.name}</div>
                {item.product.sku ? <div className="stock-sku">SKU {item.product.sku}</div> : null}
              </div>
              <span className={`pill ${pillClass}`} style={{ marginLeft: "auto" }}>
                {qty} left
              </span>
            </div>
          );
        })
      ) : low > 0 || negative > 0 ? (
        <>
          <div className="kpi-value">{low}</div>
          <p className="card-sub">SKU{low !== 1 ? "s" : ""} below reorder threshold</p>
          {negative > 0 ? <p className="card-sub">{negative} negative</p> : null}
        </>
      ) : (
        <p className="card-sub">No low-stock items</p>
      )}
    </BoKpiCard>
  );
}
