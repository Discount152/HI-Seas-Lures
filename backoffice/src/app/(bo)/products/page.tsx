"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, RefreshCw, Plus, Loader2, Download, ExternalLink, Package, PackageOpen } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import StatusPill from "@/components/ui/StatusPill";
import { DataTable, TBody, THead, TD, TH, TR } from "@/components/ui/Table";
import { ProductCrudPanel } from "@/components/bo/ProductCrudPanel";
import { listProducts, patchProduct, downloadProductsExportCsv, productsBulkAction, type ProductListItem, type BulkAction } from "@/lib/products";
import { storefrontBaseUrl } from "@/lib/django";
import { getProductsSummary, type ProductsSummaryResponse } from "@/lib/metrics";
import { listTags, type ProductTagItem } from "@/lib/tags";
import { djangoMediaUrl } from "@/lib/django";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useDebounce } from "@/hooks/useDebounce";
import { usePermissions } from "@/hooks/usePermissions";
import { PermissionGuard } from "@/components/bo/PermissionGuard";
import { EmptyState } from "@/components/ui/EmptyState";
import { polyline } from "@/lib/chart-utils";

export default function ProductsPage() {
  const { formatCents } = useCurrency();
  const [filters, setFilters] = useState<{ q?: string; is_active?: string; is_published?: string; archived?: string; tag?: string; ordering?: string }>({});
  const [allTags, setAllTags] = useState<ProductTagItem[]>([]);
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [summary, setSummary] = useState<ProductsSummaryResponse | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [range, setRange] = useState("30d");
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [createMode, setCreateMode] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);

  // Debounce search query to avoid excessive API calls
  const debouncedSearchQuery = useDebounce(filters.q, 400);
  
  // Permission checks
  const { can } = usePermissions();
  const canManageProducts = can("bo.manage_products");

  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    setError(false);
    setSelectedIds(new Set());
    const { status, data } = await listProducts({
      ...filters,
      q: debouncedSearchQuery,
      page,
      page_size: pageSize,
      range,
    });
    if (status === 200 && data) {
      setProducts(data.results);
      setTotalCount(data.count);
      setHasNext(data.has_next);
      setHasPrevious(data.has_previous);
    } else {
      setError(true);
    }
    setIsLoading(false);
  }, [filters, debouncedSearchQuery, page, pageSize, range]);

  const openCreate = () => {
    if (!canManageProducts) {
      alert("You don't have permission to create products.");
      return;
    }
    setCreateMode(true);
    setSelectedProductId(null);
    setPanelOpen(true);
  };
  const openEdit = (id: number) => {
    setCreateMode(false);
    setSelectedProductId(id);
    setPanelOpen(true);
  };
  const closePanel = () => {
    setPanelOpen(false);
    setCreateMode(false);
    setSelectedProductId(null);
  };

  const handleToggle = useCallback(
    async (productId: number, field: "is_published" | "is_limited_drop", currentValue: boolean) => {
      if (!canManageProducts) return;
      const newValue = !currentValue;
      const key = `${productId}:${field}`;
      setSaving((s) => ({ ...s, [key]: true }));
      const prev = products.find((p) => p.id === productId);
      setProducts((list) =>
        list.map((p) => (p.id === productId ? { ...p, [field]: newValue } : p))
      );
      const { status, data, errorBody } = await patchProduct(productId, { [field]: newValue });
      setSaving((s) => ({ ...s, [key]: false }));
      if (status >= 200 && status < 300 && data) {
        setProducts((list) =>
          list.map((p) => (p.id === productId ? { ...p, ...data } : p))
        );
        return;
      }
      setProducts((list) =>
        list.map((p) => (p.id === productId && prev ? { ...p, [field]: prev[field] } : p))
      );
      if (status === 400 && errorBody?.error === "archived" && field === "is_published") {
        setSelectedProductId(productId);
        setPanelOpen(true);
      }
    },
    [products, canManageProducts]
  );

  const fetchSummary = useCallback(async () => {
    const { status, data } = await getProductsSummary({ range });
    if (status === 200 && data) {
      setSummary(data);
    }
  }, [range]);

  useEffect(() => {
    queueMicrotask(() => fetchProducts());
  }, [fetchProducts]);

  useEffect(() => {
    queueMicrotask(() => fetchSummary());
  }, [fetchSummary]);

  useEffect(() => {
    listTags().then(({ data }) => setAllTags(data?.results ?? []));
  }, []);

  const hasActiveFilters = !!(filters.q || filters.is_active || filters.is_published || filters.tag || filters.archived === "true");
  const clearFilters = () => {
    setFilters({});
    setPage(1);
  };

  // --- Bulk selection helpers ---
  const allOnPageSelected = products.length > 0 && products.every((p) => selectedIds.has(p.id));
  const someSelected = selectedIds.size > 0;

  const toggleOne = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (allOnPageSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(products.map((p) => p.id)));
    }
  };

  const handleBulkAction = async (action: BulkAction) => {
    if (selectedIds.size === 0) return;
    setBulkBusy(true);
    const { status, data } = await productsBulkAction(Array.from(selectedIds), action);
    setBulkBusy(false);
    if (status === 200 && data && data.updated > 0) {
      setSelectedIds(new Set());
      fetchProducts();
      fetchSummary();
    }
  };

  const handleExportSelectedCsv = async () => {
    if (selectedIds.size === 0) return;
    const selected = products.filter((p) => selectedIds.has(p.id));
    const header = "Name,SKU,Slug,Price,Weight (g),Active,Published,Limited Drop,Archived,Updated\n";
    const rows = selected.map((p) =>
      `"${p.name}","${p.sku || ""}","${p.slug}",${p.price_cents},${p.weight_grams},${p.is_active},${p.is_published},${p.is_limited_drop},${p.is_archived},${p.updated_at}`,
    );
    const csv = header + rows.join("\n") + "\n";
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "products_selected_export.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = async () => {
    await downloadProductsExportCsv({
      q: debouncedSearchQuery,
      is_active: filters.is_active,
      is_published: filters.is_published,
      archived: filters.archived,
      ordering: filters.ordering,
    });
  };

  const chartData = useMemo(() => {
    if (!summary?.series_new_products) return null;
    const width = 640;
    const height = 200;
    const pad = 12;
    const counts = summary.series_new_products.map((d) => d.count);
    return {
      width,
      height,
      pad,
      line: polyline(counts, width, height, pad),
    };
  }, [summary]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        subtitle="Product analytics and inventory management"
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
            <PermissionGuard permission="bo.manage_products">
              <Button variant="primary" size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4 mr-1" />
                New Product
              </Button>
            </PermissionGuard>
            <Button variant="secondary" size="sm" onClick={handleExportCsv}>
              <Download className="h-4 w-4 mr-1" />
              Export CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={() => { fetchProducts(); fetchSummary(); }}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs text-gray-600 mb-1">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={filters.q || ""}
                  onChange={(e) => {
                    setFilters((prev) => ({ ...prev, q: e.target.value || undefined }));
                    setPage(1);
                  }}
                  placeholder="Name, SKU, slug..."
                  className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Status</label>
              <select
                value={filters.is_active || ""}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, is_active: e.target.value || undefined }));
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value="">All</option>
                <option value="true">Active</option>
                <option value="false">Out of Stock</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Archived</label>
              <select
                value={filters.archived ?? "false"}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, archived: e.target.value }));
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value="false">No (active list)</option>
                <option value="true">Yes</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Published</label>
              <select
                value={filters.is_published || ""}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, is_published: e.target.value || undefined }));
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value="">All</option>
                <option value="true">Published</option>
                <option value="false">Unpublished</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Sort</label>
              <select
                value={filters.ordering || "-updated_at"}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, ordering: e.target.value }));
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value="-updated_at">Updated (newest)</option>
                <option value="updated_at">Updated (oldest)</option>
                <option value="-created_at">Created (newest)</option>
                <option value="name">Name A-Z</option>
                <option value="-name">Name Z-A</option>
                <option value="-revenue_cents">Revenue High</option>
              </select>
            </div>
            {allTags.length > 0 && (
              <div>
                <label className="block text-xs text-gray-600 mb-1">Tag</label>
                <select
                  value={filters.tag || ""}
                  onChange={(e) => {
                    setFilters((prev) => ({ ...prev, tag: e.target.value || undefined }));
                    setPage(1);
                  }}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                >
                  <option value="">All tags</option>
                  {allTags.map((t) => (
                    <option key={t.id} value={String(t.id)}>{t.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          {hasActiveFilters && (
            <div className="mt-3 pt-3 border-t border-gray-100">
              <button onClick={clearFilters} className="text-xs text-indigo-600 hover:text-indigo-800">
                Clear all filters
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* KPIs — Catalog + Phase 3: low-stock */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-sm">Active (In Stock)</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-gray-900">{summary?.kpis?.active_products ?? "—"}</div></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm text-amber-600">Out of Stock</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-gray-900">{summary?.kpis?.out_of_stock ?? "—"}</div></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Published</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-gray-900">{summary?.kpis?.published ?? "—"}</div></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Products Sold <span className="font-normal text-gray-400">({range})</span></CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-gray-900">{summary?.kpis?.products_sold ?? "—"}</div></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Units Sold <span className="font-normal text-gray-400">({range})</span></CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-gray-900">{(summary?.kpis?.units_sold ?? 0).toLocaleString()}</div></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Revenue <span className="font-normal text-gray-400">({range})</span></CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-gray-900">{summary?.kpis?.revenue_cents != null ? formatCents(summary.kpis.revenue_cents) : "—"}</div></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Low stock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{summary?.kpis?.low_stock_count ?? "—"}</div>
            <Link href="/inventory/levels?low_stock=1" className="text-xs text-indigo-600 hover:text-indigo-700 mt-1 inline-block">View in Inventory →</Link>
          </CardContent>
        </Card>
      </div>

      {/* Range selector */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-500">Period:</span>
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="text-sm border border-gray-300 rounded px-2 py-1.5 bg-white"
        >
          <option value="7d">Last 7 Days</option>
          <option value="14d">Last 14 Days</option>
          <option value="30d">Last 30 Days</option>
        </select>
      </div>

      {/* Top products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Top Products by Revenue</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {(summary?.top_by_revenue ?? []).slice(0, 5).map((p) => (
                <div key={p.product_id} className="flex justify-between text-sm">
                  <span className="text-gray-700 truncate mr-3">{p.product_name}</span>
                  <span className="font-medium whitespace-nowrap">{formatCents(p.revenue_cents)}</span>
                </div>
              ))}
              {(!summary?.top_by_revenue || summary.top_by_revenue.length === 0) && (
                <span className="text-gray-400 text-sm">No sales data in this period</span>
              )}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Top Products by Units Sold</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {(summary?.top_by_units ?? []).slice(0, 5).map((p) => (
                <div key={p.product_id} className="flex justify-between text-sm">
                  <span className="text-gray-700 truncate mr-3">{p.product_name}</span>
                  <span className="font-medium whitespace-nowrap">{p.units.toLocaleString()} units</span>
                </div>
              ))}
              {(!summary?.top_by_units || summary.top_by_units.length === 0) && (
                <span className="text-gray-400 text-sm">No sales data in this period</span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* New products chart */}
      <Card>
        <CardHeader><CardTitle>New Products Over Time</CardTitle></CardHeader>
        <CardContent>
          <div className="h-48 flex items-center justify-center">
            {chartData ? (
              <svg viewBox={`0 0 ${chartData.width} ${chartData.height}`} className="w-full h-[180px]">
                <line
                  x1={chartData.pad}
                  y1={chartData.height - chartData.pad}
                  x2={chartData.width - chartData.pad}
                  y2={chartData.height - chartData.pad}
                  stroke="rgb(229 231 235)"
                  strokeWidth="1"
                />
                <polyline
                  points={chartData.line}
                  fill="none"
                  stroke="rgb(var(--accent))"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <span className="text-gray-400 text-sm">No new products in this period</span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Products Table */}
      <Card>
        <CardHeader>
          <CardTitle>Products ({totalCount})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="text-center text-gray-500 py-12">Loading…</div>
          ) : error ? (
            <div className="text-center py-12 space-y-2">
              <p className="text-red-600">Failed to load products</p>
              <Button variant="secondary" size="sm" onClick={() => { fetchProducts(); fetchSummary(); }}>Try again</Button>
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={PackageOpen}
              title={hasActiveFilters ? "No products match your filters" : "No products yet"}
              description={hasActiveFilters ? "Try clearing some filters to see more results." : undefined}
              action={
                hasActiveFilters ? (
                  <button onClick={clearFilters} className="text-sm text-indigo-600 hover:text-indigo-800 font-medium">Clear all filters</button>
                ) : (
                  <PermissionGuard permission="bo.manage_products">
                    <Button variant="primary" size="sm" onClick={openCreate}>
                      <Plus className="h-4 w-4 mr-1" />Create your first product
                    </Button>
                  </PermissionGuard>
                )
              }
            />
          ) : (
            <>
              {/* Bulk action bar */}
              {someSelected && (
                <div className="flex items-center gap-3 px-4 py-2 bg-indigo-50 border border-indigo-200 rounded-lg mb-3">
                  <span className="text-sm font-medium text-indigo-700">
                    {selectedIds.size} selected
                  </span>
                  <div className="h-4 w-px bg-indigo-200" />
                  <PermissionGuard permission="bo.manage_products">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={bulkBusy}
                      onClick={() => handleBulkAction("publish")}
                    >
                      Publish
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={bulkBusy}
                      onClick={() => handleBulkAction("unpublish")}
                    >
                      Unpublish
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={bulkBusy}
                      onClick={() => handleBulkAction("archive")}
                    >
                      Archive
                    </Button>
                  </PermissionGuard>
                  <Button variant="secondary" size="sm" onClick={handleExportSelectedCsv}>
                    <Download className="h-3.5 w-3.5 mr-1" />
                    Export Selected
                  </Button>
                  <button
                    className="ml-auto text-xs text-indigo-600 hover:text-indigo-800"
                    onClick={() => setSelectedIds(new Set())}
                  >
                    Clear selection
                  </button>
                </div>
              )}

              <DataTable>
                <THead>
                  <TH className="w-10">
                    <input
                      type="checkbox"
                      checked={allOnPageSelected}
                      onChange={toggleAll}
                      className="rounded border-gray-300"
                    />
                  </TH>
                  <TH className="w-16">Image</TH>
                  <TH>Name</TH>
                  <TH className="w-[120px]">SKU</TH>
                  <TH align="right" className="w-[100px]">Price</TH>
                  <TH className="w-[90px]">Published</TH>
                  <TH className="w-[90px]">Limited</TH>
                  <TH className="w-[110px]">Status</TH>
                  <TH align="right" className="w-[90px]">Units</TH>
                  <TH align="right" className="w-[100px]">Revenue</TH>
                  <TH className="w-[100px]">Updated</TH>
                  <TH className="w-[80px]">Links</TH>
                </THead>
                <TBody>
                  {products.map((product) => (
                    <TR key={product.id} onClick={() => openEdit(product.id)}>
                      <TD>
                        <div onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedIds.has(product.id)}
                            onChange={() => toggleOne(product.id)}
                            className="rounded border-gray-300"
                          />
                        </div>
                      </TD>
                      <TD>
                        {product.primary_image_url ? (
                          <Image
                            src={djangoMediaUrl(product.primary_image_url)}
                            alt={product.name}
                            width={40}
                            height={40}
                            className="w-10 h-10 object-cover rounded"
                          />
                        ) : (
                          <div className="w-10 h-10 bg-gray-200 rounded" />
                        )}
                      </TD>
                      <TD className="font-medium">{product.name}</TD>
                      <TD subtle>{product.sku || "—"}</TD>
                      <TD align="right">{formatCents(product.price_cents)}</TD>
                      <TD>
                        <div onClick={(e) => e.stopPropagation()}>
                          {saving[`${product.id}:is_published`] ? (
                            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                          ) : (
                            <input
                              type="checkbox"
                              checked={product.is_published}
                              disabled={product.is_archived}
                              onChange={() => handleToggle(product.id, "is_published", product.is_published)}
                              className="rounded border-gray-300"
                            />
                          )}
                        </div>
                      </TD>
                      <TD>
                        <div onClick={(e) => e.stopPropagation()}>
                          {saving[`${product.id}:is_limited_drop`] ? (
                            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                          ) : (
                            <input
                              type="checkbox"
                              checked={product.is_limited_drop}
                              onChange={() => handleToggle(product.id, "is_limited_drop", product.is_limited_drop)}
                              className="rounded border-gray-300"
                            />
                          )}
                        </div>
                      </TD>
                      <TD>
                        <StatusPill tone={product.is_active ? "success" : product.is_archived ? "neutral" : "warn"}>
                          {product.is_archived ? "Archived" : product.is_active ? "In stock" : "Out of Stock"}
                        </StatusPill>
                      </TD>
                      <TD align="right">{product.units_sold ?? "—"}</TD>
                      <TD align="right" className="font-medium">
                        {product.revenue_cents != null ? formatCents(product.revenue_cents) : "—"}
                      </TD>
                      <TD subtle>{new Date(product.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</TD>
                      <TD>
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          {product.is_published && (
                            <a
                              href={`${storefrontBaseUrl()}/products/${product.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-700"
                              title="View on storefront"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          )}
                          <Link
                            href={`/inventory/levels?q=${encodeURIComponent(product.sku || product.name)}`}
                            className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-700"
                            title="View in Inventory"
                          >
                            <Package className="h-4 w-4" />
                          </Link>
                        </div>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </DataTable>

              {/* Pagination */}
              <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Page {page} · {totalCount.toLocaleString()} product{totalCount !== 1 ? "s" : ""}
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

      {/* Create/Edit Panel */}
      <ProductCrudPanel
        isOpen={panelOpen}
        createMode={createMode}
        productId={selectedProductId}
        onClose={closePanel}
        onSave={() => {
          fetchProducts();
          fetchSummary();
        }}
      />
    </div>
  );
}
