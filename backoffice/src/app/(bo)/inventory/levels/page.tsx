"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Search, RefreshCw, AlertTriangle, Download, Pencil, Plus } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DataTable, TBody, THead, TD, TH, TR } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import {
  getInventoryLevels,
  getInventorySummary,
  createStockMovement,
  downloadLevelsExportCsv,
  type StockLevelItem,
} from "@/lib/inventory";
import { listProducts, type ProductListItem } from "@/lib/products";
import { useCurrency } from "@/contexts/CurrencyContext";
import Link from "next/link";

export default function InventoryLevelsPage() {
  const { formatCents } = useCurrency();
  const [filters, setFilters] = useState<{
    q?: string;
    location_id?: string;
    is_active?: boolean;
    low_stock?: boolean;
    negative?: boolean;
  }>({});
  const [levels, setLevels] = useState<StockLevelItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [exportLoading, setExportLoading] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const [adjustItem, setAdjustItem] = useState<StockLevelItem | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [summary, setSummary] = useState<{
    total_skus: number;
    low_stock_count: number;
    inventory_value_cents: number;
    negative_stock_count: number;
    movements_last_24h: number;
  } | null>(null);

  const fetchSummary = useCallback(async () => {
    const locationId = filters.location_id || "main";
    const { status, data } = await getInventorySummary({ location_id: locationId });
    if (status === 200 && data) {
      setSummary({
        total_skus: data.total_skus,
        low_stock_count: data.low_stock_count,
        inventory_value_cents: data.inventory_value_cents,
        negative_stock_count: data.negative_stock_count,
        movements_last_24h: data.movements_last_24h,
      });
    } else {
      setSummary(null);
    }
  }, [filters.location_id]);

  const fetchLevels = useCallback(async () => {
    setIsLoading(true);
    const { status, data } = await getInventoryLevels({
      ...filters,
      page,
      ordering: "-last_movement_at",
    });
    if (status === 200 && data) {
      setLevels(data.results);
      setTotalCount(data.count);
      setHasNext(data.has_next);
    }
    setIsLoading(false);
  }, [filters, page]);

  useEffect(() => {
    queueMicrotask(() => fetchLevels());
  }, [fetchLevels]);

  useEffect(() => {
    queueMicrotask(() => fetchSummary());
  }, [fetchSummary]);

  const handleSearch = () => {
    setFilters((prev) => ({ ...prev, q: searchQuery || undefined }));
    setPage(1);
  };

  const toggleFilter = (key: keyof typeof filters, value: boolean) => {
    setFilters((prev) => ({ ...prev, [key]: prev[key] === value ? undefined : value }));
    setPage(1);
  };

  const handleExportCsv = async () => {
    setExportLoading(true);
    setExportError(null);
    const { ok, error } = await downloadLevelsExportCsv({
      q: filters.q,
      location_id: filters.location_id,
      low_stock: filters.low_stock,
      negative: filters.negative,
      is_active: filters.is_active === undefined ? undefined : String(filters.is_active),
    });
    setExportLoading(false);
    if (!ok) setExportError(error ?? "Export failed");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock Levels"
        subtitle="View and manage inventory levels"
        right={
          <div className="flex flex-wrap gap-2 items-center">
            <Button size="sm" onClick={() => setAddModalOpen(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Add to inventory
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportCsv} disabled={exportLoading}>
              <Download className="h-4 w-4 mr-1" />
              {exportLoading ? "Exporting…" : "Export CSV"}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => { fetchLevels(); fetchSummary(); }}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
            {exportError && (
              <span className="text-sm text-red-600">{exportError.slice(0, 50)}</span>
            )}
          </div>
        }
      />

      {/* Phase 3: Stock-level KPIs */}
      {summary != null && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardHeader><CardTitle className="text-xs font-medium text-gray-500">Total SKUs</CardTitle></CardHeader>
            <CardContent><div className="text-xl font-bold text-gray-900">{summary.total_skus.toLocaleString()}</div></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-xs font-medium text-amber-600">Low stock</CardTitle></CardHeader>
            <CardContent>
              <div className="text-xl font-bold text-gray-900">{summary.low_stock_count.toLocaleString()}</div>
              <Button variant="outline" size="sm" className="mt-1" onClick={() => toggleFilter("low_stock", true)}>Filter</Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-xs font-medium text-gray-500">Inventory value</CardTitle></CardHeader>
            <CardContent><div className="text-xl font-bold text-gray-900">{formatCents(summary.inventory_value_cents)}</div></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-xs font-medium text-red-600">Negative stock</CardTitle></CardHeader>
            <CardContent><div className="text-xl font-bold text-gray-900">{summary.negative_stock_count.toLocaleString()}</div></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-xs font-medium text-gray-500">Movements (24h)</CardTitle></CardHeader>
            <CardContent><div className="text-xl font-bold text-gray-900">{summary.movements_last_24h.toLocaleString()}</div></CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
                <input
                  type="text"
                  placeholder="Search by product name, SKU..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                />
              </div>
            </div>
            <Button onClick={handleSearch}>Search</Button>
            <Button
              variant={filters.low_stock ? "default" : "outline"}
              onClick={() => toggleFilter("low_stock", true)}
            >
              <AlertTriangle className="h-4 w-4 mr-1" />
              Low Stock
            </Button>
            <Button
              variant={filters.negative ? "default" : "outline"}
              onClick={() => toggleFilter("negative", true)}
            >
              Negative
            </Button>
            <Button
              variant={filters.is_active === false ? "default" : "outline"}
              onClick={() => toggleFilter("is_active", false)}
            >
              Inactive Products
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <div className="text-center py-8 text-gray-500">Loading...</div>
          ) : levels.length === 0 ? (
            <div className="text-center py-8 space-y-3">
              <p className="text-gray-500">No stock levels found</p>
              <Button variant="outline" size="sm" onClick={() => setAddModalOpen(true)}>
                <Plus className="h-4 w-4 mr-1" />
                Add a product to inventory
              </Button>
            </div>
          ) : (
            <>
              <DataTable>
                <THead>
                    <TH>Product</TH>
                    <TH>SKU</TH>
                    <TH>Location</TH>
                    <TH>Quantity</TH>
                    <TH>Available</TH>
                    <TH>Reserved</TH>
                    <TH>Reorder Point</TH>
                    <TH>Last Movement</TH>
                    <TH>Actions</TH>
                </THead>
                <TBody>
                  {levels.map((level) => (
                    <TR key={level.id}>
                      <TD>
                        <div className="font-medium">{level.product.name}</div>
                        {!level.product.is_active && (
                          <span className="text-xs text-red-500">Inactive</span>
                        )}
                      </TD>
                      <TD className="font-mono text-sm">{level.product.sku || "N/A"}</TD>
                      <TD>{level.location_id}</TD>
                      <TD>
                        <span className={level.quantity < 0 ? "text-red-500 font-medium" : ""}>
                          {level.quantity}
                        </span>
                      </TD>
                      <TD>{level.available_quantity}</TD>
                      <TD>{level.reserved_quantity}</TD>
                      <TD>{level.reorder_point ?? "—"}</TD>
                      <TD>
                        {level.last_movement_at
                          ? new Date(level.last_movement_at).toLocaleDateString()
                          : "Never"}
                      </TD>
                      <TD>
                        <div className="flex gap-1">
                          <Button variant="outline" size="sm" onClick={() => setAdjustItem(level)} title="Quick adjust">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Link href={`/inventory/scan?sku=${level.product.sku || level.product.id}`}>
                            <Button variant="outline" size="sm">
                              Scan
                            </Button>
                          </Link>
                        </div>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </DataTable>

              {/* Pagination */}
              <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-gray-500">
                  Showing {levels.length} of {totalCount} items
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={!hasNext}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Quick Adjust Modal */}
      {adjustItem && (
        <QuickAdjustModal
          item={adjustItem}
          onClose={() => setAdjustItem(null)}
          onSuccess={() => {
            setAdjustItem(null);
            fetchLevels();
          }}
        />
      )}

      {/* Add to Inventory Modal */}
      {addModalOpen && (
        <AddToInventoryModal
          onClose={() => setAddModalOpen(false)}
          onSuccess={() => {
            setAddModalOpen(false);
            fetchLevels();
          }}
        />
      )}
    </div>
  );
}

/* ---- Quick Adjust Modal ---- */

function QuickAdjustModal({
  item,
  onClose,
  onSuccess,
}: {
  item: StockLevelItem;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [delta, setDelta] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deltaNum = parseInt(delta, 10);
  const newQty = Number.isFinite(deltaNum) ? item.quantity + deltaNum : null;

  const handleSubmit = async () => {
    if (!Number.isFinite(deltaNum) || deltaNum === 0) return;
    setSaving(true);
    setError(null);
    const { status } = await createStockMovement({
      product_id: item.product.id,
      movement_type: "adjustment",
      quantity_delta: deltaNum,
      location_id: item.location_id,
      notes: notes || undefined,
    });
    setSaving(false);
    if (status >= 200 && status < 300) {
      onSuccess();
    } else {
      setError("Failed to create adjustment");
    }
  };

  return (
    <Modal isOpen onClose={onClose} title={`Adjust: ${item.product.name}`}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-500">Current quantity</span>
            <div className="font-medium text-lg">{item.quantity}</div>
          </div>
          <div>
            <span className="text-gray-500">New quantity</span>
            <div className={`font-medium text-lg ${newQty !== null && newQty < 0 ? "text-red-600" : ""}`}>
              {newQty !== null ? newQty : "—"}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Adjustment delta (positive to add, negative to subtract)
          </label>
          <input
            type="number"
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            placeholder="e.g. 5 or -3"
            autoFocus
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Notes (optional)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            placeholder="Reason for adjustment"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={saving || !Number.isFinite(deltaNum) || deltaNum === 0}
          >
            {saving ? "Saving…" : "Apply Adjustment"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/* ---- Add to Inventory Modal ---- */

function AddToInventoryModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [productSearch, setProductSearch] = useState("");
  const [productResults, setProductResults] = useState<ProductListItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductListItem | null>(null);
  const [quantity, setQuantity] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleProductSearch = useCallback((q: string) => {
    setProductSearch(q);
    setSelectedProduct(null);

    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (!q.trim()) {
      setProductResults([]);
      return;
    }

    searchTimeoutRef.current = setTimeout(async () => {
      setSearching(true);
      const { status, data } = await listProducts({ q: q.trim(), page_size: 15, is_active: "true" });
      if (status === 200 && data) {
        setProductResults(data.results);
      }
      setSearching(false);
    }, 350);
  }, []);

  const qtyNum = parseInt(quantity, 10);

  const handleSubmit = async () => {
    if (!selectedProduct || !Number.isFinite(qtyNum) || qtyNum <= 0) return;
    setSaving(true);
    setError(null);
    const { status } = await createStockMovement({
      product_id: selectedProduct.id,
      movement_type: "receipt",
      quantity_delta: qtyNum,
      location_id: "main",
    });
    setSaving(false);
    if (status >= 200 && status < 300) {
      onSuccess();
    } else {
      setError("Failed to add product to inventory");
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Add to Inventory">
      <div className="space-y-4">
        {/* Product search */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Search product by name or SKU
          </label>
          {selectedProduct ? (
            <div className="flex items-center justify-between rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-2">
              <div>
                <div className="text-sm font-medium text-gray-900">{selectedProduct.name}</div>
                <div className="text-xs text-gray-500">SKU: {selectedProduct.sku || "N/A"}</div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSelectedProduct(null);
                  setProductSearch("");
                  setProductResults([]);
                }}
              >
                Change
              </Button>
            </div>
          ) : (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => handleProductSearch(e.target.value)}
                className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-lg"
                placeholder="Type product name or SKU…"
                autoFocus
              />
              {searching && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">Searching…</span>
              )}
              {!searching && productResults.length > 0 && (
                <div className="absolute z-10 mt-1 w-full max-h-60 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                  {productResults.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="w-full text-left px-3 py-2 hover:bg-indigo-50 border-b border-gray-100 last:border-0"
                      onClick={() => {
                        setSelectedProduct(p);
                        setProductResults([]);
                        setProductSearch("");
                      }}
                    >
                      <div className="text-sm font-medium text-gray-900">{p.name}</div>
                      <div className="text-xs text-gray-500">SKU: {p.sku || "N/A"}</div>
                    </button>
                  ))}
                </div>
              )}
              {!searching && productSearch.trim() && productResults.length === 0 && (
                <div className="absolute z-10 mt-1 w-full rounded-lg border border-gray-200 bg-white shadow-lg px-3 py-3 text-center text-sm text-gray-400">
                  No products found
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quantity */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Quantity to add
          </label>
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            placeholder="e.g. 50"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={saving || !selectedProduct || !Number.isFinite(qtyNum) || qtyNum <= 0}
          >
            {saving ? "Adding…" : "Add to Inventory"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
