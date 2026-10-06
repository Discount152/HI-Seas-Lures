"use client";

import { useCallback, useEffect, useState } from "react";
import {
  RefreshCw,
  Activity,
  Printer,
  Package,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  AlertTriangle,
  QrCode,
  Info,
} from "lucide-react";
import PageHeader from "@/bo/components/PageHeader";
import { Card, CardHeader, CardTitle } from "@/bo/ui/Card";
import { Badge } from "@/bo/ui/Badge";
import { Button } from "@/bo/ui/Button";
import { cn } from "@/bo/lib/cn";
import Link from "next/link";
import {
  getInventorySummary,
  getInventoryLevels,
  downloadInventoryLabelsPdf,
  type InventorySummaryResponse,
  type StockLevelItem,
  type MovementType,
} from "@/bo/lib/inventory";
import { useCurrency } from "@/bo/contexts/CurrencyContext";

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
          <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>
            Loading inventory data…
          </div>
        </Card>
      </div>
    );
  }

  if (error && !summary) {
    return (
      <div className="space-y-6">
        <PageHeader title="Inventory" subtitle="Stock levels, movements, and QR scanning" />
        <Card>
          <div style={{ padding: "32px 0", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <p className="msg-err">{error}</p>
            <Button variant="secondary" size="sm" onClick={fetchAll}>
              <RefreshCw /> Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const movementsByType = summary?.movements_by_type ?? {};
  const totalMovements7d = Object.values(movementsByType).reduce((a, b) => a + b, 0);

  return (
    <div>
      <PageHeader
        title="Inventory"
        subtitle={`Location: ${locationId} · Stock levels, movements, and QR scanning`}
        right={
          <>
            <Link href="/bo/inventory/scan">
              <Button variant="ghost" size="sm"><QrCode /> Scan QR</Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handlePrintLabels(true)}
              disabled={labelsLoading}
            >
              <Printer />
              {labelsLoading ? "Generating…" : "Print labels"}
            </Button>
            <Button variant="primary" size="sm" onClick={fetchAll}>
              <RefreshCw /> Refresh
            </Button>
            {labelsError && <span className="msg-err">{labelsError.slice(0, 50)}</span>}
          </>
        }
      />

      {/* KPI row */}
      <div className="kpi-5">
        <section className="card">
          <div className="card-head">
            <div className="card-title">Products in stock</div>
            <div className="chip-icon ci-indigo"><Package /></div>
          </div>
          <div className="kpi-value">{summary?.total_skus ?? 0}</div>
          <div className="card-sub" style={{ marginTop: 8 }}>Distinct SKUs with a stock level</div>
        </section>
        <section className="card">
          <div className="card-head">
            <div className="card-title">Inventory value</div>
            <div className="chip-icon ci-teal"><DollarSign /></div>
          </div>
          <div className="kpi-value">{formatCents(summary?.inventory_value_cents ?? 0)}</div>
          <div className="card-sub" style={{ marginTop: 8 }}>Qty × unit price (active products)</div>
        </section>
        <section className="card">
          <div className="card-head">
            <div className="card-title">Low stock</div>
            <div className="chip-icon ci-amber"><AlertTriangle /></div>
          </div>
          <div className="kpi-value" style={summary && summary.low_stock_count > 0 ? { color: "var(--warn)" } : undefined}>
            {summary?.low_stock_count ?? 0}
          </div>
          <div className="card-sub" style={{ marginTop: 8 }}>At or below reorder point</div>
        </section>
        <section className="card">
          <div className="card-head"><div className="card-title">Negative stock</div></div>
          <div className="kpi-value" style={summary && summary.negative_stock_count > 0 ? { color: "var(--danger)" } : undefined}>
            {summary?.negative_stock_count ?? 0}
          </div>
          <div className="card-sub" style={{ marginTop: 8 }}>Quantity below zero</div>
        </section>
        <section className="card">
          <div className="card-head"><div className="card-title">Movements (24h)</div></div>
          <div className="kpi-value">{summary?.movements_last_24h ?? 0}</div>
          <div className="card-sub" style={{ marginTop: 8 }}>Stock changes in last 24 hours</div>
        </section>
      </div>

      {/* Movement breakdown (7d) */}
      {totalMovements7d > 0 && (
        <Card style={{ marginBottom: 16 }}>
          <CardHeader>
            <div>
              <CardTitle>Movement breakdown</CardTitle>
              <div className="card-sub">Last 7 days</div>
            </div>
          </CardHeader>
          <div className="mchips">
            {Object.entries(movementsByType)
              .sort(([, a], [, b]) => b - a)
              .map(([type, count]) => (
                <div key={type} className="mchip">
                  <span className="n">{count}</span>
                  <span className="l">{MOVEMENT_TYPE_LABELS[type as MovementType] ?? type}</span>
                </div>
              ))}
          </div>
        </Card>
      )}

      <div className="grid" style={{ marginBottom: 16 }}>
        {/* Low Stock Items */}
        <Card className="col-6">
          <CardHeader>
            <CardTitle>Low stock items</CardTitle>
            <Link href="/bo/inventory/levels?low_stock=1">
              <Button variant="ghost" size="sm">View all</Button>
            </Link>
          </CardHeader>
          {lowStockItems.length === 0 ? (
            <p style={{ padding: "16px 0", textAlign: "center", color: "var(--muted-2)", fontSize: 12 }}>No low stock items</p>
          ) : (
            lowStockItems.map((item) => (
              <div key={item.id} className="ohrow">
                <div style={{ minWidth: 0 }}>
                  <div className="oh-id">{item.product.name}</div>
                  <div className="oh-meta">
                    SKU {item.product.sku || "N/A"} · Qty{" "}
                    <b style={item.quantity < 0 ? { color: "var(--danger)" } : { color: "var(--text)" }}>{item.quantity}</b>
                    {item.reorder_point != null && <> · Reorder at {item.reorder_point}</>}
                    {item.reorder_quantity != null && <> · <Badge tone="accent">Order {item.reorder_quantity}</Badge></>}
                  </div>
                </div>
                <Link href={`/bo/inventory/scan?sku=${item.product.sku || item.product.id}`} style={{ flexShrink: 0 }}>
                  <Button variant="ghost" size="sm">Scan</Button>
                </Link>
              </div>
            ))
          )}
        </Card>

        {/* Recent Movements */}
        <Card className="col-6">
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <Link href="/bo/inventory/movements">
              <Button variant="ghost" size="sm">View all</Button>
            </Link>
          </CardHeader>
          {(!summary?.recent_movements || summary.recent_movements.length === 0) ? (
            <p style={{ padding: "16px 0", textAlign: "center", color: "var(--muted-2)", fontSize: 12 }}>No recent movements</p>
          ) : (
            summary.recent_movements.map((m) => (
              <div key={m.movement_id} className="ohrow">
                <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                  <span className={cn("act-ic", m.quantity_delta >= 0 ? "act-up" : "act-down")}>
                    {m.quantity_delta >= 0 ? <ArrowUpRight /> : <ArrowDownRight />}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div className="oh-id">{m.product_name}</div>
                    <div className="oh-meta">
                      {MOVEMENT_TYPE_LABELS[m.movement_type] ?? m.movement_type} ·{" "}
                      <span style={{ color: m.quantity_delta >= 0 ? "#15803d" : "var(--danger)", fontWeight: 600 }}>
                        {m.quantity_delta >= 0 ? "+" : ""}{m.quantity_delta}
                      </span>
                      {m.user_name && <> · by {m.user_name}</>}
                    </div>
                  </div>
                </div>
                <span className="oh-meta" style={{ flexShrink: 0 }}>
                  {new Date(m.created_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            ))
          )}
        </Card>
      </div>

      {/* Top Moved Products (7d) */}
      {summary && summary.top_moved_products.length > 0 && (
        <Card style={{ marginBottom: 16 }}>
          <CardHeader>
            <div>
              <CardTitle>Most active products</CardTitle>
              <div className="card-sub">Last 7 days</div>
            </div>
          </CardHeader>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {summary.top_moved_products.map((p) => (
              <div key={p.product_id} className="ohrow" style={{ marginBottom: 0 }}>
                <div style={{ minWidth: 0 }}>
                  <div className="oh-id">{p.product_name}</div>
                  <div className="oh-meta">SKU {p.product_sku || "N/A"}</div>
                </div>
                <Badge tone="neutral">{p.movement_count} moves</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Quick Links */}
      <div className="quicklinks">
        <Link className="hub-card" href="/bo/inventory/levels">
          <div className="hub-ic"><Package /></div>
          <div><h3>Stock Levels</h3><p>View and manage all stock levels</p></div>
        </Link>
        <Link className="hub-card" href="/bo/inventory/movements">
          <div className="hub-ic"><Activity /></div>
          <div><h3>Movements Log</h3><p>Audit trail of all stock movements</p></div>
        </Link>
        <Link className="hub-card" href="/bo/inventory/scan">
          <div className="hub-ic"><QrCode /></div>
          <div><h3>QR Scanner</h3><p>Scan QR codes to update inventory</p></div>
        </Link>
      </div>

      <div className="footnote">
        <Info strokeWidth={1.9} />
        Low-stock and negative-stock KPIs use amber/red · activity shows +/− deltas
      </div>
    </div>
  );
}
