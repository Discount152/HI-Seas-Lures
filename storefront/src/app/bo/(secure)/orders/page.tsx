"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Download, RefreshCw, ExternalLink, ShoppingCart, Info } from "lucide-react";
import PageHeader from "@/bo/components/PageHeader";
import { SummaryKpiCard } from "@/bo/components/SummaryKpiCard";
import { Card, CardHeader, CardTitle } from "@/bo/ui/Card";
import { Button } from "@/bo/ui/Button";
import StatusPill from "@/bo/ui/StatusPill";
import { TBody, THead, TD, TR } from "@/bo/ui/Table";
import { Dropdown, DropdownItem } from "@/bo/ui/Dropdown";
import { Modal } from "@/bo/ui/Modal";
import { OrderDetailDrawer } from "@/bo/components/OrderDetailDrawer";
import {
  getOrdersList,
  getOrdersSummary,
  bulkUpdateOrderStatus,
  exportOrdersCSV,
} from "@/bo/lib/metrics";
import { useBoFetch } from "@/bo/lib/useBoFetch";
import { saveFilterPreset, loadFilterPresets, deleteFilterPreset, type FilterPreset } from "@/bo/lib/filters";
import { useCurrency } from "@/bo/contexts/CurrencyContext";
import { storefrontBaseUrl } from "@/bo/lib/urls";
import { useDebounce } from "@/bo/hooks/useDebounce";
import { usePermissions } from "@/bo/hooks/usePermissions";
import { PermissionGuard } from "@/bo/components/PermissionGuard";
import { EmptyState } from "@/bo/ui/EmptyState";
import { polyline } from "@/bo/lib/chart-utils";

type FilterState = {
  date_from?: string;
  date_to?: string;
  status?: string;
  q?: string;
  min_total?: string;
  max_total?: string;
  country?: string;
  user_type?: string;
  ordering?: string;
};

const POLL_INTERVAL_MS = 30000;

const RANGE_LABELS: Record<string, string> = {
  "7d": "Last 7 days",
  "14d": "Last 14 days",
  "30d": "Last 30 days",
};

function formatOrderStatus(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
}

function statusTone(status: string): "success" | "warn" | "danger" {
  if (status === "paid") return "success";
  if (status === "pending") return "warn";
  return "danger";
}

function deltaDirection(current: number, previous: number | undefined): "up" | "down" | "neutral" {
  if (previous == null || previous === 0) return "neutral";
  return current >= previous ? "up" : "down";
}

function pctDelta(current: number, previous: number): string | null {
  if (previous === 0) return null;
  const pct = ((current - previous) / previous) * 100;
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
}

export default function OrdersPage() {
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<FilterState>({});
  const [page, setPage] = useState(1);
  const [selectedOrders, setSelectedOrders] = useState<Set<number>>(new Set());
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<number | null>(null);
  const [range, setRange] = useState("7d");
  const [compare, setCompare] = useState(false);
  const [presets, setPresets] = useState<FilterPreset[]>([]);
  const [pageMessage, setPageMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [exportLoading, setExportLoading] = useState(false);
  const [showSavePresetModal, setShowSavePresetModal] = useState(false);

  const debouncedSearchQuery = useDebounce(filters.q, 400);
  const [presetNameInput, setPresetNameInput] = useState("");
  const [bulkConfirmStatus, setBulkConfirmStatus] = useState<"paid" | "pending" | null>(null);

  const { formatCents } = useCurrency();
  const { can } = usePermissions();
  const canManageOrders = can("bo.manage_orders");

  const ordersFetcher = useCallback(
    () => getOrdersList({ ...filters, q: debouncedSearchQuery, page }),
    [filters, debouncedSearchQuery, page]
  );
  const { data: ordersData, isLoading, error, refetch: refetchOrders } = useBoFetch({
    fetcher: ordersFetcher,
  });
  const orders = ordersData?.results ?? [];
  const totalCount = ordersData?.count ?? 0;
  const hasNext = ordersData?.has_next ?? false;
  const hasPrevious = ordersData?.has_previous ?? false;
  const pageSize = ordersData?.page_size ?? 50;

  const summaryFetcher = useCallback(
    () => getOrdersSummary({ range, compare, status: filters.status?.toLowerCase() }),
    [range, compare, filters.status]
  );
  const { data: summary, isLoading: isLoadingSummary, error: summaryError, refetch: refetchSummary } = useBoFetch({
    fetcher: summaryFetcher,
  });

  const unifiedLoading =
    (isLoading && ordersData === undefined) || (isLoadingSummary && !summary && !summaryError);

  useEffect(() => {
    setPresets(loadFilterPresets());
  }, []);

  useEffect(() => {
    const openId = searchParams.get("open");
    if (openId) {
      const id = parseInt(openId, 10);
      if (!Number.isNaN(id)) setSelectedOrderDetail(id);
    }
  }, [searchParams]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.hidden) return;
      refetchOrders();
      refetchSummary();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [refetchOrders, refetchSummary]);

  const handleFilterChange = (key: keyof FilterState, value: string | undefined) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined }));
    setPage(1);
    setSelectedOrders(new Set());
  };

  const hasActiveFilters = !!(
    filters.date_from ||
    filters.date_to ||
    filters.status ||
    filters.q ||
    filters.min_total ||
    filters.max_total ||
    filters.country ||
    filters.user_type
  );

  const clearFilters = () => {
    setFilters({});
    setPage(1);
    setSelectedOrders(new Set());
  };

  const filterChips = useMemo(() => {
    const chips: { key: keyof FilterState; label: string; display: string }[] = [];
    if (filters.date_from) chips.push({ key: "date_from", label: "From", display: filters.date_from });
    if (filters.date_to) chips.push({ key: "date_to", label: "To", display: filters.date_to });
    if (filters.status) chips.push({ key: "status", label: "Status", display: formatOrderStatus(filters.status) });
    if (filters.user_type) {
      chips.push({
        key: "user_type",
        label: "Customer type",
        display: filters.user_type === "registered" ? "Registered" : "Guest",
      });
    }
    if (filters.q) chips.push({ key: "q", label: "Search", display: filters.q });
    if (filters.country) chips.push({ key: "country", label: "Region", display: filters.country });
    if (filters.min_total) chips.push({ key: "min_total", label: "Min total", display: filters.min_total });
    if (filters.max_total) chips.push({ key: "max_total", label: "Max total", display: filters.max_total });
    return chips;
  }, [filters]);

  const handleOpenSavePreset = () => {
    setPresetNameInput("");
    setShowSavePresetModal(true);
  };

  const handleSavePreset = () => {
    const name = presetNameInput.trim();
    if (!name) return;
    const preset: FilterPreset = {
      id: Date.now().toString(),
      name,
      filters: filters as Record<string, string | number | boolean>,
    };
    saveFilterPreset(preset);
    setPresets(loadFilterPresets());
    setShowSavePresetModal(false);
  };

  const handleLoadPreset = (preset: FilterPreset) => {
    setFilters(preset.filters as FilterState);
    setPage(1);
  };

  const BULK_CONFIRM_THRESHOLD = 10;

  const requestBulkStatusUpdate = (newStatus: "paid" | "pending") => {
    if (selectedOrders.size > BULK_CONFIRM_THRESHOLD) {
      setBulkConfirmStatus(newStatus);
    } else {
      handleBulkStatusUpdate(newStatus);
    }
  };

  const confirmBulkStatusUpdate = () => {
    if (bulkConfirmStatus) {
      handleBulkStatusUpdate(bulkConfirmStatus);
      setBulkConfirmStatus(null);
    }
  };

  const handleBulkStatusUpdate = async (newStatus: string) => {
    if (selectedOrders.size === 0) return;
    if (!canManageOrders) {
      setPageMessage({ type: "error", text: "You don't have permission to manage orders." });
      return;
    }

    const orderIds = Array.from(selectedOrders);
    const { status, data } = await bulkUpdateOrderStatus(orderIds, newStatus as "paid" | "pending" | "failed");

    if (status === 200 && data) {
      if (data.failed > 0) {
        setPageMessage({
          type: "error",
          text: `Updated ${data.updated} orders. ${data.failed} failed: ${data.errors.map((e: { order_id: number; reason: string }) => `Order ${e.order_id}: ${e.reason}`).join(", ")}`,
        });
      } else {
        setPageMessage({ type: "success", text: `${data.updated} order(s) updated.` });
        setTimeout(() => setPageMessage(null), 5000);
      }
      setSelectedOrders(new Set());
      refetchOrders();
      refetchSummary();
    } else {
      setPageMessage({
        type: "error",
        text: `Failed to update orders: ${data?.errors?.map((e: { reason: string }) => e.reason).join(", ") || "Unknown error"}`,
      });
    }
  };

  const handleExport = async () => {
    if (!canManageOrders) {
      setPageMessage({ type: "error", text: "You don't have permission to export orders." });
      return;
    }
    setExportLoading(true);
    setPageMessage(null);
    try {
      await exportOrdersCSV({
        date_from: filters.date_from,
        date_to: filters.date_to,
        status: filters.status,
        q: filters.q,
        min_total: filters.min_total,
        max_total: filters.max_total,
        country: filters.country,
        user_type: filters.user_type,
        ordering: filters.ordering,
      });
      setPageMessage({ type: "success", text: "Export downloaded." });
      setTimeout(() => setPageMessage(null), 5000);
    } catch (err) {
      setPageMessage({
        type: "error",
        text: `Export failed: ${err instanceof Error ? err.message : "Unknown error"}`,
      });
    } finally {
      setExportLoading(false);
    }
  };

  const chartData = useMemo(() => {
    if (!summary?.series_daily) return null;
    const width = 640;
    const height = 200;
    const pad = 12;
    const sales = summary.series_daily.map((d) => d.net_merch_sales_cents);
    const ordersSeries = summary.series_daily.map((d) => d.orders_paid);
    return {
      width,
      height,
      pad,
      salesLine: polyline(sales, width, height, pad),
      ordersLine: polyline(ordersSeries, width, height, pad),
    };
  }, [summary]);

  const rangeLabel = RANGE_LABELS[range] || range;
  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  return (
    <div>
      <PageHeader
        title="Orders"
        subtitle="Sales analytics and order management"
        right={
          <>
            <a
              href={storefrontBaseUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost"
            >
              <ExternalLink strokeWidth={1.9} />
              View storefront
            </a>
            <PermissionGuard permission="bo.manage_orders">
              <Button variant="ghost" size="sm" onClick={handleExport} disabled={exportLoading} aria-label={exportLoading ? "Preparing export" : "Export orders as CSV"}>
                <Download strokeWidth={1.9} />
                {exportLoading ? "Preparing…" : "Export"}
              </Button>
            </PermissionGuard>
            <Button variant="primary" size="sm" onClick={() => { refetchOrders(); refetchSummary(); }} aria-label="Refresh orders and summary">
              <RefreshCw strokeWidth={2} />
              Refresh
            </Button>
          </>
        }
      />

      {pageMessage && (
        <p className={pageMessage.type === "error" ? "msg-err" : "msg-ok"} style={{ marginBottom: 16 }} role="alert">
          {pageMessage.text}{" "}
          <button
            type="button"
            onClick={() => setPageMessage(null)}
            style={{ marginLeft: 8, fontWeight: 600, background: "none", border: 0, cursor: "pointer", color: "inherit" }}
            aria-label="Dismiss"
          >
            ×
          </button>
        </p>
      )}

      <div className="toolbar">
        <div className="filters">
          <div className="field">
            <label>Date from</label>
            <input
              type="date"
              value={filters.date_from || ""}
              onChange={(e) => handleFilterChange("date_from", e.target.value)}
            />
          </div>
          <div className="field">
            <label>Date to</label>
            <input
              type="date"
              value={filters.date_to || ""}
              onChange={(e) => handleFilterChange("date_to", e.target.value)}
            />
          </div>
          <div className="field">
            <label>Status</label>
            <select value={filters.status || ""} onChange={(e) => handleFilterChange("status", e.target.value)}>
              <option value="">All</option>
              <option value="PAID">Paid</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>
          <div className="field">
            <label>Customer type</label>
            <select value={filters.user_type || ""} onChange={(e) => handleFilterChange("user_type", e.target.value)}>
              <option value="">All</option>
              <option value="registered">Registered</option>
              <option value="guest">Guest</option>
            </select>
          </div>
          <div className="field">
            <label>Search</label>
            <div className="with-icon">
              <Search strokeWidth={2} aria-hidden />
              <input
                type="text"
                value={filters.q || ""}
                onChange={(e) => handleFilterChange("q", e.target.value)}
                placeholder="Order ID, email, name…"
              />
            </div>
          </div>
          <div className="field">
            <label>Region</label>
            <input
              type="text"
              value={filters.country || ""}
              onChange={(e) => handleFilterChange("country", e.target.value.toUpperCase())}
              placeholder="e.g. US, AU"
            />
          </div>
          <div className="field">
            <label>Presets</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Button variant="ghost" size="sm" onClick={handleOpenSavePreset}>
                Save preset
              </Button>
              <Dropdown
                align="left"
                button={({ toggle }) => (
                  <Button variant="ghost" size="sm" onClick={toggle}>
                    Load preset
                  </Button>
                )}
              >
                {({ close }) => (
                  <>
                    {presets.length === 0 ? (
                      <DropdownItem onClick={close}>No presets saved</DropdownItem>
                    ) : (
                      presets.map((preset) => (
                        <div key={preset.id} className="ohrow" style={{ marginBottom: 4 }}>
                          <button
                            type="button"
                            onClick={() => {
                              handleLoadPreset(preset);
                              close();
                            }}
                            style={{ flex: 1, textAlign: "left", background: "none", border: 0, cursor: "pointer", font: "inherit", fontSize: 13 }}
                          >
                            {preset.name}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteFilterPreset(preset.id);
                              setPresets(loadFilterPresets());
                            }}
                            className="rowdel"
                            aria-label={`Delete preset ${preset.name}`}
                          >
                            ×
                          </button>
                        </div>
                      ))
                    )}
                  </>
                )}
              </Dropdown>
            </div>
          </div>
        </div>
        {filterChips.length > 0 && (
          <div className="chips">
            {filterChips.map((chip) => (
              <span key={chip.key} className="fchip">
                {chip.label}: {chip.display}
                <button
                  type="button"
                  aria-label={`Remove ${chip.label} filter`}
                  onClick={() => handleFilterChange(chip.key, undefined)}
                >
                  ×
                </button>
              </span>
            ))}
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

      {unifiedLoading ? (
        <Card>
          <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>Loading…</div>
        </Card>
      ) : (
        <>
          {summaryError && !summary ? (
            <Card>
              <div style={{ padding: "32px 0", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                <p className="msg-err">Failed to load summary</p>
                <Button variant="ghost" size="sm" onClick={() => refetchSummary()}>
                  Retry
                </Button>
              </div>
            </Card>
          ) : summary ? (
            <>
              <label className="check" style={{ marginBottom: 16, display: "inline-flex" }}>
                <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />
                Compare to previous period
              </label>
              <div className="kpi-4">
                <SummaryKpiCard
                  title="Net Merchandise Sales"
                  subtitle={rangeLabel}
                  value={formatCents(summary.kpis.net_merch_sales_cents)}
                  delta={
                    summary.compare
                      ? pctDelta(summary.kpis.net_merch_sales_cents, summary.compare.net_merch_sales_cents)
                      : null
                  }
                  deltaDirection={
                    summary.compare
                      ? deltaDirection(summary.kpis.net_merch_sales_cents, summary.compare.net_merch_sales_cents)
                      : "neutral"
                  }
                  compareLabel={compare ? "vs previous" : undefined}
                />
                <SummaryKpiCard
                  title="Orders Paid"
                  subtitle={rangeLabel}
                  value={summary.kpis.orders_paid}
                  delta={
                    summary.compare ? pctDelta(summary.kpis.orders_paid, summary.compare.orders_paid) : null
                  }
                  deltaDirection={
                    summary.compare
                      ? deltaDirection(summary.kpis.orders_paid, summary.compare.orders_paid)
                      : "neutral"
                  }
                  compareLabel={compare ? "vs previous" : undefined}
                />
                <SummaryKpiCard
                  title="Average Order Value"
                  subtitle={rangeLabel}
                  value={formatCents(summary.kpis.aov_cents)}
                  delta={
                    summary.compare ? pctDelta(summary.kpis.aov_cents, summary.compare.aov_cents) : null
                  }
                  deltaDirection={
                    summary.compare
                      ? deltaDirection(summary.kpis.aov_cents, summary.compare.aov_cents)
                      : "neutral"
                  }
                  compareLabel={
                    compare
                      ? "vs previous"
                      : `${(summary.kpis.discount_rate_bps / 100).toFixed(1)}% discount rate`
                  }
                />
                <section className="card">
                  <div className="card-head">
                    <div>
                      <div className="card-title">Status Breakdown</div>
                      <div className="card-sub">{rangeLabel}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 9, marginTop: 2 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <StatusPill tone="success">Paid</StatusPill>
                      <span style={{ fontWeight: 600, color: "var(--text)", fontVariantNumeric: "tabular-nums" }}>
                        {summary.status_breakdown.paid}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <StatusPill tone="warn">Pending</StatusPill>
                      <span style={{ fontWeight: 600, color: "var(--text)", fontVariantNumeric: "tabular-nums" }}>
                        {summary.status_breakdown.pending}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <StatusPill tone="danger">Failed</StatusPill>
                      <span style={{ fontWeight: 600, color: "var(--text)", fontVariantNumeric: "tabular-nums" }}>
                        {summary.status_breakdown.failed}
                      </span>
                    </div>
                  </div>
                </section>
              </div>
            </>
          ) : null}

          {summary && chartData && (
            <div className="grid" style={{ marginBottom: 16 }}>
              <Card className="col-6">
                <CardHeader>
                  <CardTitle>Sales Over Time</CardTitle>
                  <div className="field" style={{ minWidth: 120 }}>
                    <select value={range} onChange={(e) => setRange(e.target.value)}>
                      <option value="7d">7 Days</option>
                      <option value="14d">14 Days</option>
                      <option value="30d">30 Days</option>
                    </select>
                  </div>
                </CardHeader>
                <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg viewBox={`0 0 ${chartData.width} ${chartData.height}`} style={{ width: "100%", height: 200 }}>
                    <line
                      x1={chartData.pad}
                      y1={chartData.height - chartData.pad}
                      x2={chartData.width - chartData.pad}
                      y2={chartData.height - chartData.pad}
                      stroke="var(--border)"
                      strokeWidth="1"
                    />
                    <polyline
                      points={chartData.salesLine}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </Card>
              <Card className="col-6">
                <CardHeader>
                  <CardTitle>Orders Over Time</CardTitle>
                </CardHeader>
                <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg viewBox={`0 0 ${chartData.width} ${chartData.height}`} style={{ width: "100%", height: 200 }}>
                    <line
                      x1={chartData.pad}
                      y1={chartData.height - chartData.pad}
                      x2={chartData.width - chartData.pad}
                      y2={chartData.height - chartData.pad}
                      stroke="var(--border)"
                      strokeWidth="1"
                    />
                    <polyline
                      points={chartData.ordersLine}
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </Card>
            </div>
          )}

          {summary?.top_shipping_countries && summary.top_shipping_countries.length > 0 && (
            <Card style={{ marginBottom: 16 }}>
              <CardHeader>
                <div>
                  <CardTitle>Top shipping countries</CardTitle>
                  <div className="card-sub">{rangeLabel}</div>
                </div>
              </CardHeader>
              <div>
                {summary.top_shipping_countries.slice(0, 10).map((c) => {
                  const totalOrders = summary.kpis.orders_paid || 1;
                  const pct = (c.orders / totalOrders) * 100;
                  return (
                    <div key={c.country} style={{ marginBottom: 12 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                        <button
                          type="button"
                          onClick={() => handleFilterChange("country", c.country)}
                          className="link-mono"
                          style={{ fontWeight: 600, background: "none", border: 0, cursor: "pointer", padding: 0 }}
                        >
                          {c.country}
                        </button>
                        <span style={{ color: "var(--muted)" }}>
                          {c.orders.toLocaleString()} ({pct.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="bar">
                        <span style={{ width: `${Math.min(100, pct)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {selectedOrders.size > 0 && (
            <PermissionGuard permission="bo.manage_orders">
              <div className="bulkbar">
                <span className="lbl">
                  {selectedOrders.size} order{selectedOrders.size !== 1 ? "s" : ""} selected
                </span>
                <div className="acts">
                  <Button variant="ghost" size="sm" onClick={() => requestBulkStatusUpdate("paid")}>
                    Mark paid
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => requestBulkStatusUpdate("pending")}>
                    Mark pending
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedOrders(new Set())}>
                    Clear
                  </Button>
                </div>
              </div>
            </PermissionGuard>
          )}

          <div className="table-card">
            <div className="table-head">
              <div className="t">
                Orders <span>({totalCount.toLocaleString()})</span>
              </div>
              <div className="field" style={{ minWidth: 150 }}>
                <select
                  value={filters.ordering || "-created_at"}
                  onChange={(e) => handleFilterChange("ordering", e.target.value)}
                  aria-label="Sort orders"
                >
                  <option value="-created_at">Newest first</option>
                  <option value="created_at">Oldest first</option>
                  <option value="-total_cents">Highest total</option>
                  <option value="total_cents">Lowest total</option>
                </select>
              </div>
            </div>

            {isLoading ? (
              <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>Loading…</div>
            ) : error ? (
              <div style={{ padding: "48px 0", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                <p className="msg-err">Failed to load orders</p>
                <Button variant="ghost" size="sm" onClick={() => refetchOrders()}>
                  Retry
                </Button>
              </div>
            ) : orders.length === 0 ? (
              <EmptyState
                icon={ShoppingCart}
                title={hasActiveFilters ? "No orders match your filters" : "No orders yet"}
                description={hasActiveFilters ? "Try clearing some filters to see more results." : undefined}
                action={hasActiveFilters ? <Button variant="ghost" size="sm" onClick={clearFilters}>Clear filters</Button> : undefined}
              />
            ) : (
              <>
                <div className="table-scroll">
                  <table className="data">
                    <THead>
                      <tr>
                        <th style={{ width: 44 }}>
                          <input
                            type="checkbox"
                            className="cbx"
                            checked={selectedOrders.size === orders.length && orders.length > 0}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedOrders(new Set(orders.map((o) => o.id)));
                              } else {
                                setSelectedOrders(new Set());
                              }
                            }}
                            aria-label="Select all"
                          />
                        </th>
                        <th style={{ width: 96 }}>Order</th>
                        <th style={{ width: 90 }}>Invoice</th>
                        <th>Customer</th>
                        <th>Shipping</th>
                        <th className="c" style={{ width: 70 }}>Items</th>
                        <th className="r" style={{ width: 110 }}>Total</th>
                        <th style={{ width: 120 }}>Status</th>
                        <th style={{ width: 130 }}>Date</th>
                      </tr>
                    </THead>
                    <TBody>
                      {orders.map((order) => (
                        <TR
                          key={order.id}
                          onClick={() => setSelectedOrderDetail(order.id)}
                          selected={selectedOrders.has(order.id)}
                        >
                          <TD>
                            <input
                              type="checkbox"
                              className="cbx"
                              checked={selectedOrders.has(order.id)}
                              onChange={(e) => {
                                e.stopPropagation();
                                const newSet = new Set(selectedOrders);
                                if (e.target.checked) {
                                  newSet.add(order.id);
                                } else {
                                  newSet.delete(order.id);
                                }
                                setSelectedOrders(newSet);
                              }}
                              onClick={(e) => e.stopPropagation()}
                              aria-label={`Select order ${order.id}`}
                            />
                          </TD>
                          <TD className="id">#{order.id}</TD>
                          <TD className="cell-sub">{order.invoice_number ?? "—"}</TD>
                          <TD>
                            <div className="cell-strong">{order.shipping_name || order.email}</div>
                            <div className="cell-sub">{order.email}</div>
                          </TD>
                          <TD>
                            <div>{order.shipping_name}</div>
                            <div className="cell-sub">
                              {order.shipping_postcode} · {order.shipping_country}
                            </div>
                          </TD>
                          <TD align="center" className="num">
                            {order.items_count}
                          </TD>
                          <TD align="right" className="cell-strong">
                            {formatCents(order.total_cents)}
                          </TD>
                          <TD>
                            <StatusPill tone={statusTone(order.status)}>
                              {formatOrderStatus(order.status)}
                            </StatusPill>
                          </TD>
                          <TD className="cell-sub">
                            {new Date(order.created_at).toLocaleDateString(undefined, {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </TD>
                        </TR>
                      ))}
                    </TBody>
                  </table>
                </div>

                <div className="pager">
                  <div className="info">
                    Page <b>{page}</b> of <b>{totalPages}</b> · <b>{totalCount.toLocaleString()}</b> order{totalCount !== 1 ? "s" : ""}
                  </div>
                  <div className="btns">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={!hasPrevious}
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

          <div className="footnote">
            <Info strokeWidth={1.9} />
            Click any row to open the order detail drawer · select rows for bulk actions
          </div>
        </>
      )}

      <Modal
        isOpen={bulkConfirmStatus !== null}
        onClose={() => setBulkConfirmStatus(null)}
        title="Confirm bulk update"
      >
        <div className="dfield">
          <p style={{ fontSize: 13, color: "var(--muted)" }}>
            Update {selectedOrders.size} order(s) to <strong>{bulkConfirmStatus?.toUpperCase()}</strong>? This action cannot be undone.
          </p>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
            <Button variant="ghost" size="sm" onClick={() => setBulkConfirmStatus(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={confirmBulkStatusUpdate}>
              Update
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showSavePresetModal}
        onClose={() => setShowSavePresetModal(false)}
        title="Save filter preset"
      >
        <div className="dfield">
          <label htmlFor="preset-name">Preset name</label>
          <input
            id="preset-name"
            type="text"
            value={presetNameInput}
            onChange={(e) => setPresetNameInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSavePreset()}
            placeholder="e.g. Last 30 days paid"
            autoFocus
          />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
            <Button variant="ghost" size="sm" onClick={() => setShowSavePresetModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSavePreset} disabled={!presetNameInput.trim()}>
              Save
            </Button>
          </div>
        </div>
      </Modal>

      <OrderDetailDrawer
        orderId={selectedOrderDetail}
        isOpen={selectedOrderDetail !== null}
        onClose={() => setSelectedOrderDetail(null)}
        onOrderUpdated={() => { refetchOrders(); refetchSummary(); }}
      />
    </div>
  );
}
