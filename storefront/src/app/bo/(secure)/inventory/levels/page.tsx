"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Search, RefreshCw, AlertTriangle, Download, Pencil, Plus, ChevronLeft, Info } from "lucide-react";
import PageHeader from "@/bo/components/PageHeader";
import BoKpiMini from "@/bo/components/BoKpiMini";
import { Button } from "@/bo/ui/Button";
import { TBody, THead, TD, TH, TR } from "@/bo/ui/Table";
import { Modal } from "@/bo/ui/Modal";
import {
  getInventoryLevels,
  getInventorySummary,
  createStockMovement,
  downloadLevelsExportCsv,
  type StockLevelItem,
} from "@/bo/lib/inventory";
import { listProducts, type ProductListItem } from "@/bo/lib/products";
import { useCurrency } from "@/bo/contexts/CurrencyContext";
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

  const hasActiveFilters = !!(filters.q || filters.low_stock || filters.negative || filters.is_active === false);

  const clearFilters = () => {
    setFilters({});
    setSearchQuery("");
    setPage(1);
  };

  return (
    <div>
      <PageHeader
        title="Stock Levels"
        subtitle="View and manage inventory levels"
        right={
          <>
            <Button size="sm" variant="primary" onClick={() => setAddModalOpen(true)}>
              <Plus /> Add to inventory
            </Button>
            <Button variant="ghost" size="sm" onClick={handleExportCsv} disabled={exportLoading}>
              <Download />
              {exportLoading ? "Exporting…" : "Export CSV"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { fetchLevels(); fetchSummary(); }}>
              <RefreshCw /> Refresh
            </Button>
            {exportError && <span className="msg-err">{exportError.slice(0, 50)}</span>}
          </>
        }
      />

      {summary != null && (
        <div className="kpi-5">
          <BoKpiMini label="Total SKUs" value={summary.total_skus.toLocaleString()} />
          <BoKpiMini
            label="Low stock"
            value={
              <span style={summary.low_stock_count > 0 ? { color: "var(--warn)" } : undefined}>
                {summary.low_stock_count.toLocaleString()}
              </span>
            }
            warn={summary.low_stock_count > 0}
            action={
              <Button variant="ghost" size="sm" onClick={() => toggleFilter("low_stock", true)}>
                Filter
              </Button>
            }
          />
          <BoKpiMini label="Inventory value" value={formatCents(summary.inventory_value_cents)} />
          <BoKpiMini
            label="Negative stock"
            value={
              <span style={summary.negative_stock_count > 0 ? { color: "var(--danger)" } : undefined}>
                {summary.negative_stock_count.toLocaleString()}
              </span>
            }
            warn={summary.negative_stock_count > 0}
          />
          <BoKpiMini label="Movements (24h)" value={summary.movements_last_24h.toLocaleString()} />
        </div>
      )}

      <div className="toolbar">
        <div className="filters">
          <div className="field">
            <label>Search</label>
            <div className="with-icon">
              <Search strokeWidth={2} aria-hidden />
              <input
                type="text"
                placeholder="Product name, SKU…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
          </div>
          <div className="field">
            <label>&nbsp;</label>
            <Button size="sm" variant="primary" onClick={handleSearch}>Search</Button>
          </div>
        </div>
        <div className="chips">
          <Button
            variant={filters.low_stock ? "primary" : "ghost"}
            size="sm"
            onClick={() => toggleFilter("low_stock", true)}
          >
            <AlertTriangle /> Low stock
          </Button>
          <Button
            variant={filters.negative ? "primary" : "ghost"}
            size="sm"
            onClick={() => toggleFilter("negative", true)}
          >
            Negative
          </Button>
          <Button
            variant={filters.is_active === false ? "primary" : "ghost"}
            size="sm"
            onClick={() => toggleFilter("is_active", false)}
          >
            Inactive products
          </Button>
          {filters.q && (
            <span className="fchip">
              Search: {filters.q}
              <button type="button" aria-label="Remove search filter" onClick={() => { setFilters((p) => ({ ...p, q: undefined })); setSearchQuery(""); setPage(1); }}>×</button>
            </span>
          )}
          {filters.low_stock && (
            <span className="fchip">
              Low stock
              <button type="button" aria-label="Remove low stock filter" onClick={() => toggleFilter("low_stock", true)}>×</button>
            </span>
          )}
          {filters.negative && (
            <span className="fchip">
              Negative
              <button type="button" aria-label="Remove negative filter" onClick={() => toggleFilter("negative", true)}>×</button>
            </span>
          )}
          {filters.is_active === false && (
            <span className="fchip">
              Inactive
              <button type="button" aria-label="Remove inactive filter" onClick={() => toggleFilter("is_active", false)}>×</button>
            </span>
          )}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              style={{ fontSize: 12, fontWeight: 600, color: "var(--primary-strong)", background: "none", border: 0, cursor: "pointer", marginLeft: 2 }}
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      <div className="table-card">
        <div className="table-head">
          <div className="t">
            Stock levels <span>({totalCount.toLocaleString()})</span>
          </div>
        </div>

        {isLoading ? (
          <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>Loading…</div>
        ) : levels.length === 0 ? (
          <div style={{ padding: "48px 0", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <p style={{ color: "var(--muted)", fontSize: 13 }}>No stock levels found</p>
            <Button variant="ghost" size="sm" onClick={() => setAddModalOpen(true)}>
              <Plus /> Add a product to inventory
            </Button>
          </div>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data">
                <THead>
                  <TH>Product</TH>
                  <TH>SKU</TH>
                  <TH>Location</TH>
                  <TH align="center">Quantity</TH>
                  <TH align="center">Available</TH>
                  <TH align="center">Reserved</TH>
                  <TH align="center">Reorder</TH>
                  <TH>Last movement</TH>
                  <TH align="right">Actions</TH>
                </THead>
                <TBody>
                  {levels.map((level) => (
                    <TR key={level.id}>
                      <TD>
                        <div className="cell-strong">{level.product.name}</div>
                        {!level.product.is_active && (
                          <span className="pill danger" style={{ marginTop: 4 }}>Inactive</span>
                        )}
                      </TD>
                      <TD className="cell-sub">{level.product.sku || "N/A"}</TD>
                      <TD>{level.location_id}</TD>
                      <TD align="center" className="num">
                        <span style={level.quantity < 0 ? { color: "var(--danger)", fontWeight: 600 } : level.reorder_point != null && level.quantity <= level.reorder_point ? { color: "var(--warn)", fontWeight: 600 } : undefined}>
                          {level.quantity}
                        </span>
                      </TD>
                      <TD align="center" className="num">{level.available_quantity}</TD>
                      <TD align="center" className="num">{level.reserved_quantity}</TD>
                      <TD align="center" className="num">{level.reorder_point ?? "—"}</TD>
                      <TD className="cell-sub">
                        {level.last_movement_at
                          ? new Date(level.last_movement_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
                          : "Never"}
                      </TD>
                      <TD align="right">
                        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                          <Button variant="ghost" size="sm" onClick={() => setAdjustItem(level)} title="Quick adjust">
                            <Pencil />
                          </Button>
                          <Link href={`/bo/inventory/scan?sku=${level.product.sku || level.product.id}`}>
                            <Button variant="ghost" size="sm">Scan</Button>
                          </Link>
                        </div>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </table>
            </div>

            <div className="pager">
              <div className="info">
                Page <b>{page}</b> · Showing <b>{levels.length}</b> of <b>{totalCount.toLocaleString()}</b> item{totalCount !== 1 ? "s" : ""}
              </div>
              <div className="btns">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="ghost"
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
      </div>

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

      {addModalOpen && (
        <AddToInventoryModal
          onClose={() => setAddModalOpen(false)}
          onSuccess={() => {
            setAddModalOpen(false);
            fetchLevels();
          }}
        />
      )}

      <Link href="/bo/inventory" className="backlink">
        <ChevronLeft strokeWidth={2} style={{ height: 15, width: 15 }} />
        Back to Inventory
      </Link>

      <div className="footnote">
        <Info strokeWidth={1.9} />
        Low-stock quantities use amber · negative quantities use red
      </div>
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
      <div className="mgrid" style={{ gridTemplateColumns: "1fr 1fr", marginBottom: 16 }}>
        <div className="mcell">
          <div className="ml">Current quantity</div>
          <div className="mv">{item.quantity}</div>
        </div>
        <div className="mcell">
          <div className="ml">New quantity</div>
          <div className="mv" style={newQty !== null && newQty < 0 ? { color: "var(--danger)" } : undefined}>
            {newQty !== null ? newQty : "—"}
          </div>
        </div>
      </div>

      <div className="dfield">
        <label>Adjustment delta (positive to add, negative to subtract)</label>
        <input
          type="number"
          value={delta}
          onChange={(e) => setDelta(e.target.value)}
          placeholder="e.g. 5 or -3"
          autoFocus
        />
      </div>

      <div className="dfield">
        <label>Notes (optional)</label>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Reason for adjustment"
        />
      </div>

      {error && <p className="msg-err">{error}</p>}

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
        <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
        <Button
          variant="primary"
          size="sm"
          onClick={handleSubmit}
          disabled={saving || !Number.isFinite(deltaNum) || deltaNum === 0}
        >
          {saving ? "Saving…" : "Apply adjustment"}
        </Button>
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
      <div className="dfield">
        <label>Search product by name or SKU</label>
        {selectedProduct ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 10px", border: "1px solid var(--primary-weak-border)", borderRadius: "var(--radius-sm)", background: "var(--primary-weak)" }}>
            <div>
              <div className="cell-strong">{selectedProduct.name}</div>
              <div className="cell-sub">SKU: {selectedProduct.sku || "N/A"}</div>
            </div>
            <Button
              variant="ghost"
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
          <div style={{ position: "relative" }}>
            <div className="with-icon">
              <Search strokeWidth={2} aria-hidden />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => handleProductSearch(e.target.value)}
                placeholder="Type product name or SKU…"
                autoFocus
                style={{ width: "100%", paddingLeft: 32 }}
              />
            </div>
            {searching && (
              <span style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", fontSize: 11, color: "var(--muted-2)" }}>Searching…</span>
            )}
            {!searching && productResults.length > 0 && (
              <div style={{ position: "absolute", zIndex: 10, marginTop: 4, width: "100%", maxHeight: 240, overflowY: "auto", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", background: "var(--panel-raise)", boxShadow: "var(--shadow-sm)" }}>
                {productResults.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    style={{ width: "100%", textAlign: "left", padding: "8px 10px", background: "transparent", border: 0, borderBottom: "1px solid var(--border)", cursor: "pointer", font: "inherit" }}
                    onClick={() => {
                      setSelectedProduct(p);
                      setProductResults([]);
                      setProductSearch("");
                    }}
                  >
                    <div className="cell-strong">{p.name}</div>
                    <div className="cell-sub">SKU: {p.sku || "N/A"}</div>
                  </button>
                ))}
              </div>
            )}
            {!searching && productSearch.trim() && productResults.length === 0 && (
              <div style={{ position: "absolute", zIndex: 10, marginTop: 4, width: "100%", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", background: "var(--panel-raise)", boxShadow: "var(--shadow-sm)", padding: "12px 10px", textAlign: "center", fontSize: 13, color: "var(--muted-2)" }}>
                No products found
              </div>
            )}
          </div>
        )}
      </div>

      <div className="dfield">
        <label>Quantity to add</label>
        <input
          type="number"
          min={1}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="e.g. 50"
        />
      </div>

      {error && <p className="msg-err">{error}</p>}

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
        <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
        <Button
          variant="primary"
          size="sm"
          onClick={handleSubmit}
          disabled={saving || !selectedProduct || !Number.isFinite(qtyNum) || qtyNum <= 0}
        >
          {saving ? "Adding…" : "Add to inventory"}
        </Button>
      </div>
    </Modal>
  );
}
