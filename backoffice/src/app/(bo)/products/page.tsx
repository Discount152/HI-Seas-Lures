"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, RefreshCw } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import StatusPill from "@/components/ui/StatusPill";
import { DataTable, TBody, THead, TD, TH, TR } from "@/components/ui/Table";
import { ProductDetailDrawer } from "@/components/bo/ProductDetailDrawer";
import { getProductsList, getProductsSummary, type ProductListItem, type ProductsSummaryResponse } from "@/lib/metrics";
import { djangoMediaUrl } from "@/lib/django";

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

export default function ProductsPage() {
  const [filters, setFilters] = useState<{ q?: string; is_active?: string; ordering?: string }>({});
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [summary, setSummary] = useState<ProductsSummaryResponse | null>(null);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingSummary, setIsLoadingSummary] = useState(true);
  const [error, setError] = useState(false);
  const [range, setRange] = useState("30d");
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);

  const fetchProducts = async () => {
    setIsLoading(true);
    setError(false);
    const { status, data } = await getProductsList({ ...filters, page });
    if (status === 200 && data) {
      setProducts(data.results);
      setTotalCount(data.count);
    } else {
      setError(true);
    }
    setIsLoading(false);
  };

  const fetchSummary = async () => {
    setIsLoadingSummary(true);
    const { status, data } = await getProductsSummary({ range });
    if (status === 200 && data) {
      setSummary(data);
    }
    setIsLoadingSummary(false);
  };

  useEffect(() => {
    fetchProducts();
  }, [filters, page]);

  useEffect(() => {
    fetchSummary();
  }, [range]);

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
          <Button variant="secondary" size="sm" onClick={() => { fetchProducts(); fetchSummary(); }}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </Button>
        }
      />

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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
                  placeholder="Name, slug..."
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
              <label className="block text-xs text-gray-600 mb-1">Sort</label>
              <select
                value={filters.ordering || "-created_at"}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, ordering: e.target.value }));
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value="-created_at">Newest First</option>
                <option value="created_at">Oldest First</option>
                <option value="name">Name A-Z</option>
                <option value="-name">Name Z-A</option>
                <option value="-revenue_cents">Revenue High</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPIs - always show section; use summary when available */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Active Products</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{summary?.kpis?.active_products ?? "—"}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Out of Stock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{summary?.kpis?.out_of_stock ?? "—"}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Products Sold</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{summary?.kpis?.products_sold ?? "—"}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Units Sold</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{(summary?.kpis?.units_sold ?? 0).toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{summary?.kpis?.revenue_cents != null ? formatCents(summary.kpis.revenue_cents) : "—"}</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts - always show section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Top Products by Revenue</CardTitle>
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
            <div className="space-y-2">
              {(summary?.top_by_revenue ?? []).slice(0, 5).map((p) => (
                <div key={p.product_id} className="flex justify-between text-sm">
                  <span className="text-gray-700">{p.product_name}</span>
                  <span className="font-medium">{formatCents(p.revenue_cents)}</span>
                </div>
              ))}
              {(!summary?.top_by_revenue || summary.top_by_revenue.length === 0) && (
                <span className="text-gray-400 text-sm">No data</span>
              )}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>New Products Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-center justify-center">
              {chartData ? (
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
                    points={chartData.line}
                    fill="none"
                    stroke="rgb(var(--accent))"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <span className="text-gray-400">No data</span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Products Table */}
      <Card>
        <CardHeader>
          <CardTitle>Products ({totalCount})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="text-center text-gray-500 py-12">Loading…</div>
          ) : error ? (
            <div className="text-center text-red-600 py-12">Failed to load products</div>
          ) : products.length === 0 ? (
            <div className="text-center text-gray-500 py-12">No products found</div>
          ) : (
            <>
              <DataTable>
                <THead>
                  <TH className="w-16">Image</TH>
                  <TH>Name</TH>
                  <TH align="right" className="w-[110px]">Price</TH>
                  <TH align="right" className="w-[100px]">Weight</TH>
                  <TH className="w-[130px]">Status</TH>
                  <TH align="right" className="w-[110px]">Units Sold</TH>
                  <TH align="right" className="w-[110px]">Revenue</TH>
                </THead>
                <TBody>
                  {products.map((product) => (
                    <TR key={product.id} onClick={() => setSelectedProductId(product.id)}>
                      <TD>
                        {product.image_url ? (
                          <img src={djangoMediaUrl(product.image_url)} alt={product.name} className="w-10 h-10 object-cover rounded" />
                        ) : (
                          <div className="w-10 h-10 bg-gray-200 rounded" />
                        )}
                      </TD>
                      <TD className="font-medium">{product.name}</TD>
                      <TD align="right">{formatCents(product.price_cents)}</TD>
                      <TD align="right" subtle>
                        {product.weight_grams}g
                      </TD>
                      <TD>
                        <StatusPill tone={product.is_active ? "success" : "danger"}>
                          {product.is_active ? "Active" : "Out of Stock"}
                        </StatusPill>
                      </TD>
                      <TD align="right">{product.units_sold}</TD>
                      <TD align="right" className="font-medium">
                        {formatCents(product.revenue_cents)}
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
                    disabled={products.length < 50}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Product Detail Drawer */}
      <ProductDetailDrawer
        productId={selectedProductId}
        isOpen={selectedProductId !== null}
        onClose={() => setSelectedProductId(null)}
        onUpdate={() => {
          fetchProducts();
          fetchSummary();
        }}
      />
    </div>
  );
}
