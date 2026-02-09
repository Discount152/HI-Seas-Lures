"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Download, RefreshCw } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import StatusPill from "@/components/ui/StatusPill";
import { DataTable, TBody, THead, TD, TH, TR } from "@/components/ui/Table";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { OrderDetailDrawer } from "@/components/bo/OrderDetailDrawer";
import {
  getOrdersList,
  getOrdersSummary,
  bulkUpdateOrderStatus,
  exportOrdersCSV,
  type OrderListItem,
  type OrdersSummaryResponse,
} from "@/lib/metrics";
import { saveFilterPreset, loadFilterPresets, deleteFilterPreset, type FilterPreset } from "@/lib/filters";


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

function formatCents(cents: number) {
  return `€${(cents / 100).toFixed(2)}`;
}

function polyline(values: number[], width: number, height: number, pad: number): string {
  const n = values.length;
  if (n === 0) return "";
  const maxV = Math.max(...values, 1);
  const w = Math.max(width - pad * 2, 1);
  const h = Math.max(height - pad * 2, 1);
  return values
    .map((v, i) => {
      const x = pad + (n === 1 ? w / 2 : (i / (n - 1)) * w);
      const y = pad + (1 - v / maxV) * h;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
}

export default function OrdersPage() {
  const [filters, setFilters] = useState<FilterState>({});
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [summary, setSummary] = useState<OrdersSummaryResponse | null>(null);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingSummary, setIsLoadingSummary] = useState(true);
  const [error, setError] = useState(false);
  const [selectedOrders, setSelectedOrders] = useState<Set<number>>(new Set());
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<number | null>(null);
  const [range, setRange] = useState("7d");
  const [compare, setCompare] = useState(false);
  const [presets, setPresets] = useState<FilterPreset[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);
  const [showPresetMenu, setShowPresetMenu] = useState(false);

  // Load presets
  useEffect(() => {
    setPresets(loadFilterPresets());
  }, []);

  // Real-time polling (use refs to avoid stale closures)
  const fetchOrdersRef = useRef(fetchOrders);
  const fetchSummaryRef = useRef(fetchSummary);
  fetchOrdersRef.current = fetchOrders;
  fetchSummaryRef.current = fetchSummary;

  useEffect(() => {
    const poll = () => {
      if (document.hidden) return; // Don't poll when tab is hidden
      fetchOrdersRef.current();
      fetchSummaryRef.current();
    };
    const interval = setInterval(poll, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [filters, page, range, compare]);

  const fetchOrders = async () => {
    setIsLoading(true);
    setError(false);
    const { status, data } = await getOrdersList({ ...filters, page });
    if (status === 200 && data) {
      setOrders(data.results);
      setTotalCount(data.count);
    } else {
      setError(true);
    }
    setIsLoading(false);
  };

  const fetchSummary = async () => {
    setIsLoadingSummary(true);
    const { status, data } = await getOrdersSummary({ range, compare, status: filters.status?.toLowerCase() });
    if (status === 200 && data) {
      setSummary(data);
    }
    setIsLoadingSummary(false);
  };

  useEffect(() => {
    fetchOrders();
  }, [filters, page]);

  useEffect(() => {
    fetchSummary();
  }, [range, compare, filters.status]);

  const handleFilterChange = (key: keyof FilterState, value: string | undefined) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined }));
    setPage(1);
    setSelectedOrders(new Set());
  };

  const handleSavePreset = () => {
    const name = prompt("Preset name:");
    if (!name) return;
    const preset: FilterPreset = {
      id: Date.now().toString(),
      name,
      filters: filters as Record<string, string | number | boolean>,
    };
    saveFilterPreset(preset);
    setPresets(loadFilterPresets());
  };

  const handleLoadPreset = (preset: FilterPreset) => {
    setFilters(preset.filters as FilterState);
    setPage(1);
  };

  const handleBulkStatusUpdate = async (newStatus: string) => {
    if (selectedOrders.size === 0) return;
    
    const orderIds = Array.from(selectedOrders);
    const { status, data } = await bulkUpdateOrderStatus(orderIds, newStatus as "paid" | "pending" | "failed");
    
    if (status === 200 && data) {
      if (data.failed > 0) {
        setApiError(`Updated ${data.updated} orders. ${data.failed} failed: ${data.errors.map((e: { order_id: number; reason: string }) => `Order ${e.order_id}: ${e.reason}`).join(", ")}`);
      } else {
        setApiError(null);
      }
      // Refresh list and summary
      setSelectedOrders(new Set());
      fetchOrders();
      fetchSummary();
    } else {
      setApiError(`Failed to update orders: ${data?.errors?.map((e: { reason: string }) => e.reason).join(", ") || "Unknown error"}`);
    }
  };

  const handleExport = async () => {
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
    } catch (error) {
      setApiError(`Export failed: ${error instanceof Error ? error.message : "Unknown error"}`);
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders"
        subtitle="Net Merchandise Sales analytics and order management"
        right={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4 mr-1" />
              Export
            </Button>
            <Button variant="secondary" size="sm" onClick={() => { fetchOrders(); fetchSummary(); }}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
          </div>
        }
      />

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
                placeholder="NL, BE..."
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              />
            </div>
            <div className="flex items-end gap-2">
              <Button variant="secondary" size="sm" onClick={handleSavePreset}>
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
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPIs */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Net Merchandise Sales</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.net_merch_sales_cents)}</div>
              {summary.compare && (
                <div className="mt-1 text-xs text-gray-500">
                  Prev: {formatCents(summary.compare.net_merch_sales_cents)}
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Orders Paid</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{summary.kpis.orders_paid}</div>
              {summary.compare && (
                <div className="mt-1 text-xs text-gray-500">Prev: {summary.compare.orders_paid}</div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">AOV</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.aov_cents)}</div>
              <div className="mt-1 text-xs text-gray-500">
                Discount rate: {(summary.kpis.discount_rate_bps / 100).toFixed(2)}%
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Status Breakdown</CardTitle>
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
      )}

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

      {/* Bulk Actions */}
      {selectedOrders.size > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">
                {selectedOrders.size} order{selectedOrders.size !== 1 ? "s" : ""} selected
              </span>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={() => handleBulkStatusUpdate("paid")}>
                  Mark Paid
                </Button>
                <Button variant="secondary" size="sm" onClick={() => handleBulkStatusUpdate("pending")}>
                  Mark Pending
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setSelectedOrders(new Set())}>
                  Clear
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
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
            <div className="text-center text-red-600 py-12">Failed to load orders</div>
          ) : orders.length === 0 ? (
            <div className="text-center text-gray-500 py-12">No orders found</div>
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
                  Page {page} of {Math.ceil(totalCount / 50)}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={orders.length < 50}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Order Detail Drawer */}
      <OrderDetailDrawer orderId={selectedOrderDetail} isOpen={selectedOrderDetail !== null} onClose={() => setSelectedOrderDetail(null)} />
    </div>
  );
}
