"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, RefreshCw, Download, ChevronLeft, ArrowUpRight, ArrowDownRight, Info } from "lucide-react";
import PageHeader from "@/bo/components/PageHeader";
import { Button } from "@/bo/ui/Button";
import StatusPill from "@/bo/ui/StatusPill";
import { TBody, THead, TD, TH, TR } from "@/bo/ui/Table";
import { cn } from "@/bo/lib/cn";
import Link from "next/link";
import {
  getInventoryMovements,
  downloadMovementsExportCsv,
  type StockMovementItem,
  type MovementType,
} from "@/bo/lib/inventory";

const MOVEMENT_TYPE_LABELS: Record<MovementType, string> = {
  adjustment: "Adjustment",
  sale: "Sale",
  cycle_count: "Cycle Count",
  receipt: "Receipt",
  return: "Return",
  transfer: "Transfer",
  damage: "Damage",
};

export default function InventoryMovementsPage() {
  const [filters, setFilters] = useState<{
    sku?: string;
    movement_type?: MovementType;
    location_id?: string;
    date_from?: string;
    date_to?: string;
  }>({});
  const [movements, setMovements] = useState<StockMovementItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [exportLoading, setExportLoading] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const fetchMovements = useCallback(async () => {
    setIsLoading(true);
    const { status, data } = await getInventoryMovements({
      ...filters,
      page,
      ordering: "-created_at",
    });
    if (status === 200 && data) {
      setMovements(data.results);
      setTotalCount(data.count);
      setHasNext(data.has_next);
    }
    setIsLoading(false);
  }, [filters, page]);

  useEffect(() => {
    queueMicrotask(() => fetchMovements());
  }, [fetchMovements]);

  const handleSearch = () => {
    setFilters((prev) => ({ ...prev, sku: searchQuery || undefined }));
    setPage(1);
  };

  const handleExportCsv = async () => {
    setExportLoading(true);
    setExportError(null);
    const { ok, error } = await downloadMovementsExportCsv({
      sku: filters.sku,
      movement_type: filters.movement_type,
      location_id: filters.location_id,
      date_from: filters.date_from,
      date_to: filters.date_to,
    });
    setExportLoading(false);
    if (!ok) setExportError(error ?? "Export failed");
  };

  const hasActiveFilters = !!(filters.sku || filters.movement_type || filters.date_from || filters.date_to);

  const clearFilters = () => {
    setFilters({});
    setSearchQuery("");
    setPage(1);
  };

  return (
    <div>
      <PageHeader
        title="Stock Movements"
        subtitle="Audit trail of all inventory changes"
        right={
          <>
            <Button variant="ghost" size="sm" onClick={handleExportCsv} disabled={exportLoading}>
              <Download />
              {exportLoading ? "Exporting…" : "Export CSV"}
            </Button>
            <Button variant="ghost" size="sm" onClick={fetchMovements}>
              <RefreshCw /> Refresh
            </Button>
            {exportError && <span className="msg-err">{exportError.slice(0, 50)}</span>}
          </>
        }
      />

      <div className="toolbar">
        <div className="filters">
          <div className="field">
            <label>Search SKU</label>
            <div className="with-icon">
              <Search strokeWidth={2} aria-hidden />
              <input
                type="text"
                placeholder="SKU…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
          </div>
          <div className="field">
            <label>Movement type</label>
            <select
              value={filters.movement_type || ""}
              onChange={(e) => {
                setFilters((prev) => ({
                  ...prev,
                  movement_type: e.target.value ? (e.target.value as MovementType) : undefined,
                }));
                setPage(1);
              }}
            >
              <option value="">All types</option>
              {Object.entries(MOVEMENT_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>From</label>
            <input
              type="date"
              value={filters.date_from || ""}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, date_from: e.target.value || undefined }));
                setPage(1);
              }}
            />
          </div>
          <div className="field">
            <label>To</label>
            <input
              type="date"
              value={filters.date_to || ""}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, date_to: e.target.value || undefined }));
                setPage(1);
              }}
            />
          </div>
          <div className="field">
            <label>&nbsp;</label>
            <Button size="sm" variant="primary" onClick={handleSearch}>Search</Button>
          </div>
        </div>
        {hasActiveFilters && (
          <div className="chips">
            {filters.sku && (
              <span className="fchip">
                SKU: {filters.sku}
                <button type="button" aria-label="Remove SKU filter" onClick={() => { setFilters((p) => ({ ...p, sku: undefined })); setSearchQuery(""); setPage(1); }}>×</button>
              </span>
            )}
            {filters.movement_type && (
              <span className="fchip">
                Type: {MOVEMENT_TYPE_LABELS[filters.movement_type]}
                <button type="button" aria-label="Remove type filter" onClick={() => { setFilters((p) => ({ ...p, movement_type: undefined })); setPage(1); }}>×</button>
              </span>
            )}
            {filters.date_from && (
              <span className="fchip">
                From: {filters.date_from}
                <button type="button" aria-label="Remove from date filter" onClick={() => { setFilters((p) => ({ ...p, date_from: undefined })); setPage(1); }}>×</button>
              </span>
            )}
            {filters.date_to && (
              <span className="fchip">
                To: {filters.date_to}
                <button type="button" aria-label="Remove to date filter" onClick={() => { setFilters((p) => ({ ...p, date_to: undefined })); setPage(1); }}>×</button>
              </span>
            )}
            <button
              type="button"
              onClick={clearFilters}
              style={{ fontSize: 12, fontWeight: 600, color: "var(--primary-strong)", background: "none", border: 0, cursor: "pointer", marginLeft: 2 }}
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      <div className="table-card">
        <div className="table-head">
          <div className="t">
            Movements <span>({totalCount.toLocaleString()})</span>
          </div>
        </div>

        {isLoading ? (
          <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>Loading…</div>
        ) : movements.length === 0 ? (
          <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>No movements found</div>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data">
                <THead>
                  <TH>Date</TH>
                  <TH>Product</TH>
                  <TH>SKU</TH>
                  <TH>Type</TH>
                  <TH align="center">Delta</TH>
                  <TH align="center">Before</TH>
                  <TH align="center">After</TH>
                  <TH>User</TH>
                  <TH>Notes</TH>
                </THead>
                <TBody>
                  {movements.map((movement) => (
                    <TR key={movement.movement_id}>
                      <TD className="cell-sub" style={{ whiteSpace: "nowrap" }}>
                        {new Date(movement.created_at).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </TD>
                      <TD className="cell-strong">{movement.product.name}</TD>
                      <TD className="cell-sub">{movement.product.sku || "N/A"}</TD>
                      <TD>
                        <StatusPill tone="teal" dot={false}>
                          {MOVEMENT_TYPE_LABELS[movement.movement_type]}
                        </StatusPill>
                      </TD>
                      <TD align="center">
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                          <span className={cn("act-ic", movement.quantity_delta >= 0 ? "act-up" : "act-down")}>
                            {movement.quantity_delta >= 0 ? <ArrowUpRight /> : <ArrowDownRight />}
                          </span>
                          <span style={{ color: movement.quantity_delta >= 0 ? "#15803d" : "var(--danger)", fontWeight: 600 }}>
                            {movement.quantity_delta >= 0 ? "+" : ""}
                            {movement.quantity_delta}
                          </span>
                        </div>
                      </TD>
                      <TD align="center" className="num">{movement.quantity_before}</TD>
                      <TD align="center" className="num cell-strong">{movement.quantity_after}</TD>
                      <TD className="cell-sub">{movement.user?.email || "System"}</TD>
                      <TD className="cell-sub" title={movement.notes || undefined} style={{ maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {movement.notes || "—"}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </table>
            </div>

            <div className="pager">
              <div className="info">
                Page <b>{page}</b> · Showing <b>{movements.length}</b> of <b>{totalCount.toLocaleString()}</b> movement{totalCount !== 1 ? "s" : ""}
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

      <Link href="/bo/inventory" className="backlink">
        <ChevronLeft strokeWidth={2} style={{ height: 15, width: 15 }} />
        Back to Inventory
      </Link>

      <div className="footnote">
        <Info strokeWidth={1.9} />
        Positive deltas use green · negative deltas use red
      </div>
    </div>
  );
}
