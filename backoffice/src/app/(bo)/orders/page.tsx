"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Download, RefreshCw, ExternalLink, ShoppingCart } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { SummaryKpiCard } from "@/components/bo/SummaryKpiCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import StatusPill from "@/components/ui/StatusPill";
import { DataTable, TBody, THead, TD, TH, TR } from "@/components/ui/Table";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { OrderDetailDrawer } from "@/components/bo/OrderDetailDrawer";
import {
  getOrdersList,
  getOrdersSummary,
  bulkUpdateOrderStatus,
  exportOrdersCSV,
} from "@/lib/metrics";
import { useBoFetch } from "@/lib/useBoFetch";
import { saveFilterPreset, loadFilterPresets, deleteFilterPreset, type FilterPreset } from "@/lib/filters";
import { useCurrency } from "@/contexts/CurrencyContext";
import { storefrontBaseUrl } from "@/lib/django";
import { useDebounce } from "@/hooks/useDebounce";
import { usePermissions } from "@/hooks/usePermissions";
import { PermissionGuard } from "@/components/bo/PermissionGuard";
import { EmptyState } from "@/components/ui/EmptyState";
import { polyline } from "@/lib/chart-utils";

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

const POLL_INTERVAL_MS = 30000; // 30 seconds

const RANGE_LABELS: Record<string, string> = {
  "7d": "Last 7 days",
  "14d": "Last 14 days",
  "30d": "Last 30 days",
};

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
  
  // Debounce search query to avoid excessive API calls
  const debouncedSearchQuery = useDebounce(filters.q, 400);
  const [presetNameInput, setPresetNameInput] = useState("");
  const [bulkConfirmStatus, setBulkConfirmStatus] = useState<"paid" | "pending" | null>(null);

  const { formatCents } = useCurrency();
  // Permission checks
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

  // Unified loading: one block until first successful list + summary load to avoid layout jump
  const unifiedLoading =
    (isLoading && ordersData === undefined) || (isLoadingSummary && !summary && !summaryError);

  // Load presets
  useEffect(() => {
    setPresets(loadFilterPresets());
  }, []);

  // Open order detail from URL (e.g. from Documents: /orders?open=123)
  useEffect(() => {
    const openId = searchParams.get("open");
    if (openId) {
      const id = parseInt(openId, 10);
      if (!Number.isNaN(id)) setSelectedOrderDetail(id);
    }
  }, [searchParams]);

  // Polling when tab visible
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
      // Export uses the same filter set as the list (backend orders_export_csv mirrors orders_list).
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
    } catch (error) {
      setPageMessage({
        type: "error",
        text: `Export failed: ${error instanceof Error ? error.message : "Unknown error"}`,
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
    const orders = summary.series_daily.map((d) => d.orders_paid);
    return {
      width,
      height,
      pad,
      salesLine: polyline(sales, width, height, pad),
      ordersLine: polyline(orders, width, height, pad),
    };
  }, [summary]);

  const rangeLabel = RANGE_LABELS[range] || range;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders"
        subtitle="Net Merchandise Sales analytics and order management"
        right={
          <div className="flex items-center gap-2">
            <a
              href={storefrontBaseUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <ExternalLink className="h-4 w-4" />
              View storefront
            </a>
            <PermissionGuard permission="bo.manage_orders">
              <Button variant="secondary" size="sm" onClick={handleExport} disabled={exportLoading} aria-label={exportLoading ? "Preparing export" : "Export orders as CSV"}>
                <Download className="h-4 w-4 mr-1" />
                {exportLoading ? "Preparing…" : "Export"}
              </Button>
            </PermissionGuard>
            <Button variant="secondary" size="sm" onClick={() => { refetchOrders(); refetchSummary(); }} aria-label="Refresh orders and summary">
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
          </div>
        }
      />

      {/* Page message (success / error) */}
      {pageMessage && (
        <div
          className={`rounded-lg px-4 py-3 flex items-center justify-between ${
            pageMessage.type === "error" ? "bg-red-50 text-red-800 border border-red-200" : "bg-green-50 text-green-800 border border-green-200"
          }`}
          role="alert"
        >
          <span className="text-sm">{pageMessage.text}</span>
          <button
            type="button"
            onClick={() => setPageMessage(null)}
            className="text-sm font-medium opacity-80 hover:opacity-100 ml-2"
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-gray-600 mb-1">Date From</label>
              <input
                type="date"
                value={filters.date_from || ""}
                onChange={(e) => handleFilterChange("date_from", e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Date To</label>
              <input
                type="date"
                value={filters.date_to || ""}
                onChange={(e) => handleFilterChange("date_to", e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Status</label>
              <select
                value={filters.status || ""}
                onChange={(e) => handleFilterChange("status", e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value="">All</option>
                <option value="PAID">Paid</option>
                <option value="PENDING">Pending</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">User Type</label>
              <select
                value={filters.user_type || ""}
                onChange={(e) => handleFilterChange("user_type", e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value="">All</option>
                <option value="registered">Registered</option>
                <option value="guest">Guest</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={filters.q || ""}
                  onChange={(e) => handleFilterChange("q", e.target.value)}
                  placeholder="Order ID, email, name..."
                  className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Country</label>
              <input
                type="text"
                value={filters.country || ""}
                onChange={(e) => handleFilterChange("country", e.target.value.toUpperCase())}
                placeholder="e.g. NL, BE"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              />
            </div>
            <div className="flex items-end gap-2">
              <Button variant="secondary" size="sm" onClick={handleOpenSavePreset}>
                Save Preset
              </Button>
              <Dropdown
                align="left"
                button={({ toggle }) => (
                  <Button variant="secondary" size="sm" onClick={toggle}>
                    Load Preset
                  </Button>
                )}
              >
                {({ close }) => (
                  <>
                    {presets.length === 0 ? (
                      <DropdownItem onClick={close}>No presets saved</DropdownItem>
                    ) : (
                      presets.map((preset) => (
                        <div key={preset.id} className="flex items-center justify-between px-3 py-2 hover:bg-gray-50">
                          <button
                            onClick={() => {
                              handleLoadPreset(preset);
                              close();
                            }}
                            className="flex-1 text-left text-sm"
                          >
                            {preset.name}
                          </button>
                          <button
                            onClick={() => {
                              deleteFilterPreset(preset.id);
                              setPresets(loadFilterPresets());
                            }}
                            className="text-xs text-red-600 hover:text-red-700 ml-2"
                          >
                            ×
                          </button>
                        </div>
                      ))
                    )}
                  </>
                )}
              </Dropdown>
              <PermissionGuard permission="bo.manage_orders">
                <Button variant="secondary" size="sm" onClick={handleExport} disabled={exportLoading}>
                  <Download className="h-4 w-4 mr-1" />
                  {exportLoading ? "Preparing…" : "Export"}
                </Button>
              </PermissionGuard>
            </div>
          </div>
          {hasActiveFilters && (
            <div className="mt-3 pt-3 border-t border-gray-200">
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear all filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Main content: unified loading or KPIs + charts + table */}
      {unifiedLoading ? (
        <Card>
          <CardContent className="py-16 text-center text-gray-500">Loading…</CardContent>
        </Card>
      ) : (
        <>
      {/* KPIs */}
      {summaryError && !summary ? (
        <Card>
          <CardContent className="py-6">
            <div className="text-center space-y-2">
              <p className="text-sm text-red-600">Failed to load summary</p>
              <Button variant="secondary" size="sm" onClick={() => refetchSummary()}>
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : summary ? (
        <>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input
                type="checkbox"
                checked={compare}
                onChange={(e) => setCompare(e.target.checked)}
                className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              Compare to previous period
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <SummaryKpiCard
              title="Net Merchandise Sales"
              subtitle={rangeLabel}
              value={formatCents(summary.kpis.net_merch_sales_cents)}
              delta={
                summary.compare
                  ? summary.compare.net_merch_sales_cents !== 0
                    ? `${(summary.kpis.net_merch_sales_cents - summary.compare.net_merch_sales_cents) / summary.compare.net_merch_sales_cents >= 0 ? "+" : ""}${(((summary.kpis.net_merch_sales_cents - summary.compare.net_merch_sales_cents) / summary.compare.net_merch_sales_cents) * 100).toFixed(1)}%`
                    : "—"
                  : null
              }
              deltaClassName={
                summary.compare && summary.compare.net_merch_sales_cents !== 0
                  ? summary.kpis.net_merch_sales_cents >= summary.compare.net_merch_sales_cents
                    ? "text-green-600"
                    : "text-red-600"
                  : "text-gray-500"
              }
            />
            <SummaryKpiCard
              title="Orders Paid"
              subtitle={rangeLabel}
              value={summary.kpis.orders_paid}
              delta={
                summary.compare
                  ? summary.compare.orders_paid !== 0
                    ? `${(summary.kpis.orders_paid - summary.compare.orders_paid) / summary.compare.orders_paid >= 0 ? "+" : ""}${(((summary.kpis.orders_paid - summary.compare.orders_paid) / summary.compare.orders_paid) * 100).toFixed(1)}%`
                    : "—"
                  : null
              }
              deltaClassName={
                summary.compare && summary.compare.orders_paid !== 0
                  ? (summary.kpis.orders_paid ?? 0) >= (summary.compare.orders_paid ?? 0)
                    ? "text-green-600"
                    : "text-red-600"
                  : "text-gray-500"
              }
            />
            <SummaryKpiCard
              title="AOV"
              subtitle={rangeLabel}
              value={formatCents(summary.kpis.aov_cents)}
              delta={
                summary.compare
                  ? summary.compare.aov_cents !== 0
                    ? `${(summary.kpis.aov_cents - summary.compare.aov_cents) / summary.compare.aov_cents >= 0 ? "+" : ""}${(((summary.kpis.aov_cents - summary.compare.aov_cents) / summary.compare.aov_cents) * 100).toFixed(1)}%`
                    : "—"
                  : null
              }
              deltaClassName={
                summary.compare && summary.compare.aov_cents !== 0
                  ? summary.kpis.aov_cents >= summary.compare.aov_cents
                    ? "text-green-600"
                    : "text-red-600"
                  : "text-gray-500"
              }
            >
              <p className="text-xs text-gray-500 mt-1">
                Discount rate: {(summary.kpis.discount_rate_bps / 100).toFixed(2)}%
              </p>
            </SummaryKpiCard>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Status Breakdown</CardTitle>
                <p className="text-xs text-gray-500 mt-0.5">{rangeLabel}</p>
              </CardHeader>
              <CardContent>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Paid:</span>
                    <span className="font-medium">{summary.status_breakdown.paid}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pending:</span>
                    <span className="font-medium">{summary.status_breakdown.pending}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Failed:</span>
                    <span className="font-medium">{summary.status_breakdown.failed}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}

      {/* Charts */}
      {summary && chartData && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Sales Over Time</CardTitle>
                <select
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                  className="text-xs border border-gray-300 rounded px-2 py-1 bg-white"
                >
                  <option value="7d">7 Days</option>
                  <option value="14d">14 Days</option>
                  <option value="30d">30 Days</option>
                </select>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center">
                <svg viewBox={`0 0 ${chartData.width} ${chartData.height}`} className="w-full h-[200px]">
                  <line
                    x1={chartData.pad}
                    y1={chartData.height - chartData.pad}
                    x2={chartData.width - chartData.pad}
                    y2={chartData.height - chartData.pad}
                    stroke="rgb(229 231 235)"
                    strokeWidth="1"
                  />
                  <polyline
                    points={chartData.salesLine}
                    fill="none"
                    stroke="rgb(var(--accent))"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Orders Over Time</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center">
                <svg viewBox={`0 0 ${chartData.width} ${chartData.height}`} className="w-full h-[200px]">
                  <line
                    x1={chartData.pad}
                    y1={chartData.height - chartData.pad}
                    x2={chartData.width - chartData.pad}
                    y2={chartData.height - chartData.pad}
                    stroke="rgb(229 231 235)"
                    strokeWidth="1"
                  />
                  <polyline
                    points={chartData.ordersLine}
                    fill="none"
                    stroke="rgb(var(--accent2))"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Top shipping countries */}
      {summary?.top_shipping_countries && summary.top_shipping_countries.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Top shipping countries</CardTitle>
              <span className="text-xs text-gray-500">{rangeLabel}</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {summary.top_shipping_countries.slice(0, 10).map((c) => {
                const totalOrders = summary.kpis.orders_paid || 1;
                const pct = (c.orders / totalOrders) * 100;
                return (
                  <div key={c.country}>
                    <div className="flex justify-between text-sm mb-1">
                      <button
                        type="button"
                        onClick={() => {
                          handleFilterChange("country", c.country);
                        }}
                        className="text-gray-700 hover:text-indigo-600 font-medium"
                      >
                        {c.country}
                      </button>
                      <span className="text-gray-600">
                        {c.orders.toLocaleString()} ({pct.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-500"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Bulk Actions */}
      {selectedOrders.size > 0 && (
        <PermissionGuard permission="bo.manage_orders">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  {selectedOrders.size} order{selectedOrders.size !== 1 ? "s" : ""} selected
                </span>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => requestBulkStatusUpdate("paid")}>
                    Mark Paid
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => requestBulkStatusUpdate("pending")}>
                    Mark Pending
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setSelectedOrders(new Set())}>
                    Clear
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </PermissionGuard>
      )}

      {/* Orders Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Orders ({totalCount})</CardTitle>
            <div className="flex items-center gap-2">
              <select
                value={filters.ordering || "-created_at"}
                onChange={(e) => handleFilterChange("ordering", e.target.value)}
                className="text-xs border border-gray-300 rounded px-2 py-1 bg-white"
              >
                <option value="-created_at">Newest First</option>
                <option value="created_at">Oldest First</option>
                <option value="-total_cents">Highest Total</option>
                <option value="total_cents">Lowest Total</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="text-center text-gray-500 py-12">Loading…</div>
          ) : error ? (
            <div className="text-center py-12 space-y-2">
              <p className="text-red-600">Failed to load orders</p>
              <Button variant="secondary" size="sm" onClick={() => refetchOrders()}>
                Retry
              </Button>
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              icon={ShoppingCart}
              title={hasActiveFilters ? "No orders match your filters" : "No orders yet"}
              description={hasActiveFilters ? "Try clearing some filters to see more results." : undefined}
              action={hasActiveFilters ? <Button variant="secondary" size="sm" onClick={clearFilters}>Clear filters</Button> : undefined}
            />
          ) : (
            <>
              <DataTable>
                <THead>
                  <TH className="w-12">
                    <input
                      type="checkbox"
                      checked={selectedOrders.size === orders.length && orders.length > 0}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedOrders(new Set(orders.map((o) => o.id)));
                        } else {
                          setSelectedOrders(new Set());
                        }
                      }}
                    />
                  </TH>
                  <TH className="w-[120px]">Order</TH>
                  <TH className="w-[90px] hidden lg:table-cell">Invoice</TH>
                  <TH>Email</TH>
                  <TH>Shipping</TH>
                  <TH align="center" className="w-[90px]">Items</TH>
                  <TH align="right" className="w-[110px]">Total</TH>
                  <TH className="w-[130px]">Status</TH>
                  <TH className="hidden md:table-cell w-[160px]">Date</TH>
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
                        />
                      </TD>
                      <TD className="font-medium">#{order.id}</TD>
                      <TD className="hidden lg:table-cell" subtle>
                        {order.invoice_number ?? "—"}
                      </TD>
                      <TD>{order.email}</TD>
                      <TD>
                        <div className="text-sm">
                          <div>{order.shipping_name}</div>
                          <div className="text-gray-500">{order.shipping_postcode} {order.shipping_country}</div>
                        </div>
                      </TD>
                      <TD align="center" subtle>
                        {order.items_count}
                      </TD>
                      <TD align="right" className="font-medium">
                        {formatCents(order.total_cents)}
                      </TD>
                      <TD>
                        <StatusPill
                          tone={
                            order.status === "paid" ? "success" : order.status === "pending" ? "warn" : "danger"
                          }
                        >
                          {order.status.toUpperCase()}
                        </StatusPill>
                      </TD>
                      <TD className="hidden md:table-cell" subtle>
                        {new Date(order.created_at).toLocaleDateString()}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </DataTable>

              {/* Pagination */}
              <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Page {page} of {Math.ceil(totalCount / pageSize) || 1} · {totalCount.toLocaleString()} order{totalCount !== 1 ? "s" : ""}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={!hasPrevious}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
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

        </>
      )}

      {/* Bulk status confirmation */}
      <Modal
        isOpen={bulkConfirmStatus !== null}
        onClose={() => setBulkConfirmStatus(null)}
        title="Confirm bulk update"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Update {selectedOrders.size} order(s) to <strong>{bulkConfirmStatus?.toUpperCase()}</strong>? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setBulkConfirmStatus(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={confirmBulkStatusUpdate}>
              Update
            </Button>
          </div>
        </div>
      </Modal>

      {/* Save Preset Modal */}
      <Modal
        isOpen={showSavePresetModal}
        onClose={() => setShowSavePresetModal(false)}
        title="Save filter preset"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="preset-name" className="block text-sm font-medium text-gray-700 mb-1">
              Preset name
            </label>
            <input
              id="preset-name"
              type="text"
              value={presetNameInput}
              onChange={(e) => setPresetNameInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSavePreset()}
              placeholder="e.g. Last 30 days paid"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setShowSavePresetModal(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSavePreset} disabled={!presetNameInput.trim()}>
              Save
            </Button>
          </div>
        </div>
      </Modal>

      {/* Order Detail Drawer */}
      <OrderDetailDrawer
        orderId={selectedOrderDetail}
        isOpen={selectedOrderDetail !== null}
        onClose={() => setSelectedOrderDetail(null)}
        onOrderUpdated={() => { refetchOrders(); refetchSummary(); }}
      />
    </div>
  );
}
