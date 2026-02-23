"use client";

import { useCallback, useEffect, useState } from "react";
import {
  RefreshCw,
  AlertTriangle,
  TrendingDown,
  Activity,
  Printer,
  Package,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import {
  getInventorySummary,
  getInventoryLevels,
  downloadInventoryLabelsPdf,
  type InventorySummaryResponse,
  type StockLevelItem,
  type MovementType,
} from "@/lib/inventory";
import { useCurrency } from "@/contexts/CurrencyContext";

const MOVEMENT_TYPE_LABELS: Record<MovementType, string> = {
  adjustment: "Adjustment",
  sale: "Sale",
  cycle_count: "Cycle Count",
  receipt: "Receipt",
  return: "Return",
  transfer: "Transfer",
  damage: "Damage",
};

export default function InventoryPage() {
  const { formatCents } = useCurrency();
  const [summary, setSummary] = useState<InventorySummaryResponse | null>(null);
  const [lowStockItems, setLowStockItems] = useState<StockLevelItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [labelsLoading, setLabelsLoading] = useState(false);
  const [labelsError, setLabelsError] = useState<string | null>(null);

  const locationId = "main";

  const fetchAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [summaryRes, levelsRes] = await Promise.all([
        getInventorySummary({ location_id: locationId }),
        getInventoryLevels({ location_id: locationId, low_stock: true, page: 1, ordering: "quantity" }),
      ]);
      if (summaryRes.status === 200 && summaryRes.data) setSummary(summaryRes.data);
      else setError("Failed to load inventory summary");
      if (levelsRes.status === 200 && levelsRes.data) setLowStockItems(levelsRes.data.results.slice(0, 10));
    } catch {
      setError("Network error loading inventory data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handlePrintLabels = async (lowStock: boolean) => {
    setLabelsError(null);
    setLabelsLoading(true);
    const { ok, error: err } = await downloadInventoryLabelsPdf({
      low_stock: lowStock,
      location_id: locationId,
    });
    setLabelsLoading(false);
    if (!ok) setLabelsError(err ?? "Failed to download labels");
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Inventory" subtitle="Loading…" />
        <Card>
          <CardContent>
            <div className="p-12 text-center text-sm text-gray-500">Loading inventory data…</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error && !summary) {
    return (
      <div className="space-y-6">
        <PageHeader title="Inventory" subtitle="Stock levels, movements, and QR scanning" />
        <Card>
          <CardContent>
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-red-600">{error}</p>
              <Button variant="secondary" size="sm" onClick={fetchAll}>
                <RefreshCw className="h-4 w-4 mr-1" /> Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const movementsByType = summary?.movements_by_type ?? {};
  const totalMovements7d = Object.values(movementsByType).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        subtitle={`Location: ${locationId} · Stock levels, movements, and QR scanning`}
        right={
          <div className="flex flex-wrap gap-2 items-center">
            <Link href="/inventory/scan">
              <Button variant="default" size="sm">Scan QR Code</Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePrintLabels(true)}
              disabled={labelsLoading}
            >
              <Printer className="h-4 w-4 mr-1" />
              {labelsLoading ? "Generating…" : "Print labels"}
            </Button>
            <Button variant="secondary" size="sm" onClick={fetchAll}>
              <RefreshCw className="h-4 w-4 mr-1" /> Refresh
            </Button>
            {labelsError && (
              <span className="text-sm text-red-600">{labelsError.slice(0, 50)}</span>
            )}
          </div>
        }
      />

      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <KpiCard
          title="Products in Stock"
          value={summary?.total_skus ?? 0}
          icon={<Package className="h-4 w-4 text-indigo-500" />}
          description="Distinct SKUs with a stock level"
        />
        <KpiCard
          title="Inventory Value"
          value={formatCents(summary?.inventory_value_cents ?? 0)}
          icon={<DollarSign className="h-4 w-4 text-emerald-500" />}
          description="Qty × unit price (active products)"
        />
        <KpiCard
          title="Low Stock"
          value={summary?.low_stock_count ?? 0}
          icon={<AlertTriangle className="h-4 w-4 text-amber-500" />}
          description="At or below reorder point"
          warn={!!summary && summary.low_stock_count > 0}
        />
        <KpiCard
          title="Negative Stock"
          value={summary?.negative_stock_count ?? 0}
          icon={<TrendingDown className="h-4 w-4 text-red-500" />}
          description="Quantity below zero"
          bad={!!summary && summary.negative_stock_count > 0}
        />
        <KpiCard
          title="Movements (24h)"
          value={summary?.movements_last_24h ?? 0}
          icon={<Activity className="h-4 w-4 text-blue-500" />}
          description="Stock changes in last 24 hours"
        />
      </div>

      {/* Movement breakdown (7d) */}
      {totalMovements7d > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Movement Breakdown (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {Object.entries(movementsByType)
                .sort(([, a], [, b]) => b - a)
                .map(([type, count]) => (
                  <div key={type} className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2">
                    <span className="text-sm font-medium text-gray-900">{count}</span>
                    <span className="text-xs text-gray-500">
                      {MOVEMENT_TYPE_LABELS[type as MovementType] ?? type}
                    </span>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Items */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Low Stock Items</CardTitle>
              <Link href="/inventory/levels?low_stock=1">
                <Button variant="link" size="sm">View all</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {lowStockItems.length === 0 ? (
              <p className="py-4 text-center text-sm text-gray-400">No low stock items</p>
            ) : (
              <div className="space-y-2">
                {lowStockItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-gray-900 truncate">{item.product.name}</div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500 mt-0.5">
                        <span>SKU: {item.product.sku || "N/A"}</span>
                        <span>Qty: <strong className={item.quantity < 0 ? "text-red-600" : "text-gray-900"}>{item.quantity}</strong></span>
                        {item.reorder_point != null && (
                          <span>Reorder at: {item.reorder_point}</span>
                        )}
                        {item.reorder_quantity != null && (
                          <Badge tone="accent">Order {item.reorder_quantity}</Badge>
                        )}
                      </div>
                    </div>
                    <Link href={`/inventory/scan?sku=${item.product.sku || item.product.id}`} className="ml-3 shrink-0">
                      <Button variant="outline" size="sm">Scan</Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Movements */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Activity</CardTitle>
              <Link href="/inventory/movements">
                <Button variant="link" size="sm">View all</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {(!summary?.recent_movements || summary.recent_movements.length === 0) ? (
              <p className="py-4 text-center text-sm text-gray-400">No recent movements</p>
            ) : (
              <div className="space-y-2">
                {summary.recent_movements.map((m) => (
                  <div key={m.movement_id} className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-3">
                    <div className="shrink-0">
                      {m.quantity_delta >= 0 ? (
                        <ArrowUpRight className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <ArrowDownRight className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-gray-900 truncate">{m.product_name}</div>
                      <div className="flex flex-wrap items-center gap-x-3 text-xs text-gray-500 mt-0.5">
                        <span>{MOVEMENT_TYPE_LABELS[m.movement_type] ?? m.movement_type}</span>
                        <span className={m.quantity_delta >= 0 ? "text-emerald-600 font-medium" : "text-red-600 font-medium"}>
                          {m.quantity_delta >= 0 ? "+" : ""}{m.quantity_delta}
                        </span>
                        {m.user_name && <span>by {m.user_name}</span>}
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] text-gray-400">
                      {new Date(m.created_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Moved Products (7d) */}
      {summary && summary.top_moved_products.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Most Active Products (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {summary.top_moved_products.map((p) => (
                <div key={p.product_id} className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-gray-900 truncate">{p.product_name}</div>
                    <div className="text-xs text-gray-500">SKU: {p.product_sku || "N/A"}</div>
                  </div>
                  <Badge tone="neutral">{p.movement_count} moves</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/inventory/levels">
          <Card className="hover:border-indigo-300 transition cursor-pointer h-full">
            <CardContent className="flex items-start gap-4 p-5">
              <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
                <Package className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Stock Levels</h3>
                <p className="mt-1 text-xs text-gray-500">View and manage all stock levels</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/inventory/movements">
          <Card className="hover:border-indigo-300 transition cursor-pointer h-full">
            <CardContent className="flex items-start gap-4 p-5">
              <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Movements Log</h3>
                <p className="mt-1 text-xs text-gray-500">Audit trail of all stock movements</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/inventory/scan">
          <Card className="hover:border-indigo-300 transition cursor-pointer h-full">
            <CardContent className="flex items-start gap-4 p-5">
              <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
                <RefreshCw className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">QR Scanner</h3>
                <p className="mt-1 text-xs text-gray-500">Scan QR codes to update inventory</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}

/* ---- KPI Card ---- */

function KpiCard({
  title,
  value,
  icon,
  description,
  warn,
  bad,
}: {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  description: string;
  warn?: boolean;
  bad?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${bad ? "text-red-600" : warn ? "text-amber-600" : "text-gray-900"}`}>
          {value}
        </div>
        <p className="text-xs text-gray-500">{description}</p>
      </CardContent>
    </Card>
  );
}
