"use client";

import { useEffect, useState } from "react";
import { RefreshCw, AlertTriangle, TrendingDown, Activity, Printer } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { getInventorySummary, getInventoryLevels, downloadInventoryLabelsPdf, type InventorySummaryResponse } from "@/lib/inventory";

export default function InventoryPage() {
  const [summary, setSummary] = useState<InventorySummaryResponse | null>(null);
  const [lowStockItems, setLowStockItems] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [labelsLoading, setLabelsLoading] = useState(false);
  const [labelsError, setLabelsError] = useState<string | null>(null);
  const [locationId, setLocationId] = useState("main");

  const fetchSummary = async () => {
    setIsLoading(true);
    const { status, data } = await getInventorySummary({ location_id: locationId });
    if (status === 200 && data) {
      setSummary(data);
    }
    setIsLoading(false);
  };

  const fetchLowStock = async () => {
    const { status, data } = await getInventoryLevels({
      location_id: locationId,
      low_stock: true,
      page: 1,
      ordering: "quantity",
    });
    if (status === 200 && data) {
      setLowStockItems(data.results.slice(0, 10)); // Top 10 low stock items
    }
  };

  useEffect(() => {
    fetchSummary();
    fetchLowStock();
  }, [locationId]);

  const refresh = () => {
    fetchSummary();
    fetchLowStock();
  };

  const handlePrintLabels = async (lowStock: boolean) => {
    setLabelsError(null);
    setLabelsLoading(true);
    const { ok, error } = await downloadInventoryLabelsPdf({
      low_stock: lowStock,
      location_id: locationId,
    });
    setLabelsLoading(false);
    if (!ok) setLabelsError(error ?? "Failed to download labels");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        subtitle="Stock levels, movements, and QR scanning"
        right={
          <div className="flex flex-wrap gap-2 items-center">
            <Link href="/inventory/scan">
              <Button variant="default" size="sm">
                Scan QR Code
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePrintLabels(true)}
              disabled={labelsLoading}
            >
              <Printer className="h-4 w-4 mr-1" />
              {labelsLoading ? "Generating…" : "Print labels (low stock)"}
            </Button>
            <Button variant="secondary" size="sm" onClick={refresh}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
            {labelsError && (
              <span className="text-sm text-red-600" title={labelsError}>
                Labels: {labelsError.slice(0, 40)}{labelsError.length > 40 ? "…" : ""}
              </span>
            )}
          </div>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.low_stock_count ?? 0}</div>
            <p className="text-xs text-muted-foreground">Items at or below reorder point</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Negative Stock</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.negative_stock_count ?? 0}</div>
            <p className="text-xs text-muted-foreground">Items with negative quantity</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Movements (24h)</CardTitle>
            <Activity className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.movements_last_24h ?? 0}</div>
            <p className="text-xs text-muted-foreground">Stock movements in last 24 hours</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Location</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{locationId}</div>
            <p className="text-xs text-muted-foreground">Current warehouse location</p>
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Items */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Low Stock Items</CardTitle>
            <Link href="/inventory/levels?low_stock=1">
              <Button variant="link" size="sm">
                View All
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-sm text-muted-foreground">Loading...</div>
          ) : lowStockItems.length === 0 ? (
            <div className="text-sm text-muted-foreground">No low stock items</div>
          ) : (
            <div className="space-y-2">
              {lowStockItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-2 border rounded">
                  <div>
                    <div className="font-medium">{item.product.name}</div>
                    <div className="text-sm text-muted-foreground">
                      SKU: {item.product.sku || "N/A"} • Qty: {item.quantity}
                      {item.reorder_point !== null && ` / Reorder: ${item.reorder_point}`}
                    </div>
                  </div>
                  <Link href={`/inventory/scan?sku=${item.product.sku || item.product.id}`}>
                    <Button variant="outline" size="sm">
                      Scan
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top Moved Products */}
      {summary && summary.top_moved_products.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Most Active Products (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {summary.top_moved_products.map((product) => (
                <div key={product.product_id} className="flex items-center justify-between p-2 border rounded">
                  <div>
                    <div className="font-medium">{product.product_name}</div>
                    <div className="text-sm text-muted-foreground">
                      SKU: {product.product_sku || "N/A"} • {product.movement_count} movements
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/inventory/levels">
          <Card className="hover:bg-accent cursor-pointer transition-colors">
            <CardHeader>
              <CardTitle className="text-lg">Stock Levels</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">View and manage all stock levels</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/inventory/movements">
          <Card className="hover:bg-accent cursor-pointer transition-colors">
            <CardHeader>
              <CardTitle className="text-lg">Movements Log</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">View audit trail of all stock movements</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/inventory/scan">
          <Card className="hover:bg-accent cursor-pointer transition-colors">
            <CardHeader>
              <CardTitle className="text-lg">QR Scanner</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Scan QR codes to update inventory</p>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
