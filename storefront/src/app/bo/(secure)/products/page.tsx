"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, RefreshCw, Plus, Loader2, Download, ExternalLink, Package, PackageOpen, Image as ImageIcon, Info } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import PageHeader from "@/bo/components/PageHeader";
import BoKpiMini from "@/bo/components/BoKpiMini";
import { Card, CardHeader, CardTitle } from "@/bo/ui/Card";
import { Button } from "@/bo/ui/Button";
import StatusPill from "@/bo/ui/StatusPill";
import { TBody, THead, TD, TR } from "@/bo/ui/Table";
import { ProductCrudPanel } from "@/bo/components/ProductCrudPanel";
import { listProducts, patchProduct, downloadProductsExportCsv, productsBulkAction, type ProductListItem, type BulkAction } from "@/bo/lib/products";
import { storefrontBaseUrl } from "@/bo/lib/urls";
import { getProductsSummary, type ProductsSummaryResponse } from "@/bo/lib/metrics";
import { listTags, type ProductTagItem } from "@/bo/lib/tags";
import { mediaUrl } from "@/bo/lib/urls";
import { useCurrency } from "@/bo/contexts/CurrencyContext";
import { useDebounce } from "@/bo/hooks/useDebounce";
import { usePermissions } from "@/bo/hooks/usePermissions";
import { PermissionGuard } from "@/bo/components/PermissionGuard";
import { EmptyState } from "@/bo/ui/EmptyState";
import { polyline } from "@/bo/lib/chart-utils";

const RANGE_LABELS: Record<string, string> = {
  "7d": "7d",
  "14d": "14d",
  "30d": "30d",
};

function ToggleSwitch({
  checked,
  disabled,
  busy,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  busy?: boolean;
  onChange: () => void;
}) {
  if (busy) return <Loader2 className="animate-spin" style={{ height: 16, width: 16, color: "var(--muted-2)" }} />;
  return (
    <label className="tgl" onClick={(e) => e.stopPropagation()}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={onChange} />
      <span className="track" />
      <span className="knob" />
    </label>
  );
}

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

  const debouncedSearchQuery = useDebounce(filters.q, 400);

  const { can } = usePermissions();
  const canManageProducts = can("bo.manage_products");

  const numPages = useMemo(() => Math.max(1, Math.ceil(totalCount / pageSize)), [totalCount, pageSize]);
  const rangeLabel = RANGE_LABELS[range] ?? range;

  const chartData = useMemo(() => {
    if (!summary?.series_new_products || summary.series_new_products.length === 0) return null;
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

  const statusTone = (product: ProductListItem) => {
    if (product.is_archived) return "neutral" as const;
    if (product.is_active) return "success" as const;
    return "danger" as const;
  };

  const statusLabel = (product: ProductListItem) => {
    if (product.is_archived) return "Archived";
    if (product.is_active) return "In stock";
    return "Out of stock";
  };

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle="Catalog and inventory management"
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
            <Button variant="ghost" size="sm" onClick={handleExportCsv}>
              <Download strokeWidth={1.9} />
              Export CSV
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { fetchProducts(); fetchSummary(); }}>
              <RefreshCw strokeWidth={1.9} />
              Refresh
            </Button>
            <PermissionGuard permission="bo.manage_products">
              <Button variant="primary" size="sm" onClick={openCreate}>
                <Plus strokeWidth={2.1} />
                New product
              </Button>
            </PermissionGuard>
          </>
        }
      />

      {/* Filters */}
      <div className="toolbar">
        <div className="filters">
          <div className="field">
            <label>Search</label>
            <div className="with-icon">
              <Search strokeWidth={2} aria-hidden />
              <input
                type="text"
                value={filters.q || ""}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, q: e.target.value || undefined }));
                  setPage(1);
                }}
                placeholder="Name, SKU, slug…"
              />
            </div>
          </div>
          <div className="field">
            <label>Status</label>
            <select
              value={filters.is_active || ""}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, is_active: e.target.value || undefined }));
                setPage(1);
              }}
            >
              <option value="">All</option>
              <option value="true">In stock</option>
              <option value="false">Out of stock</option>
            </select>
          </div>
          <div className="field">
            <label>Published</label>
            <select
              value={filters.is_published || ""}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, is_published: e.target.value || undefined }));
                setPage(1);
              }}
            >
              <option value="">All</option>
              <option value="true">Published</option>
              <option value="false">Unpublished</option>
            </select>
          </div>
          <div className="field">
            <label>Archived</label>
            <select
              value={filters.archived ?? "false"}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, archived: e.target.value }));
                setPage(1);
              }}
            >
              <option value="false">No (active list)</option>
              <option value="true">Yes</option>
            </select>
          </div>
          {allTags.length > 0 && (
            <div className="field">
              <label>Tag</label>
              <select
                value={filters.tag || ""}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, tag: e.target.value || undefined }));
                  setPage(1);
                }}
              >
                <option value="">All tags</option>
                {allTags.map((t) => (
                  <option key={t.id} value={String(t.id)}>{t.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="field">
            <label>Sort</label>
            <select
              value={filters.ordering || "-updated_at"}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, ordering: e.target.value }));
                setPage(1);
              }}
            >
              <option value="-updated_at">Updated (newest)</option>
              <option value="updated_at">Updated (oldest)</option>
              <option value="-created_at">Created (newest)</option>
              <option value="name">Name A–Z</option>
              <option value="-name">Name Z-A</option>
              <option value="-revenue_cents">Revenue high</option>
            </select>
          </div>
          <div className="field">
            <label>Period</label>
            <select value={range} onChange={(e) => setRange(e.target.value)}>
              <option value="7d">Last 7 days</option>
              <option value="14d">Last 14 days</option>
              <option value="30d">Last 30 days</option>
            </select>
          </div>
        </div>
        {hasActiveFilters && (
          <div className="chips">
            {filters.q && (
              <span className="fchip">
                Search: {filters.q}
                <button type="button" aria-label="Remove search filter" onClick={() => setFilters((p) => ({ ...p, q: undefined }))}>×</button>
              </span>
            )}
            {filters.is_active && (
              <span className="fchip">
                Status: {filters.is_active === "true" ? "In stock" : "Out of stock"}
                <button type="button" aria-label="Remove status filter" onClick={() => setFilters((p) => ({ ...p, is_active: undefined }))}>×</button>
              </span>
            )}
            {filters.is_published && (
              <span className="fchip">
                Published: {filters.is_published === "true" ? "Yes" : "No"}
                <button type="button" aria-label="Remove published filter" onClick={() => setFilters((p) => ({ ...p, is_published: undefined }))}>×</button>
              </span>
            )}
            {filters.tag && (
              <span className="fchip">
                Tag: {allTags.find((t) => String(t.id) === filters.tag)?.name ?? filters.tag}
                <button type="button" aria-label="Remove tag filter" onClick={() => setFilters((p) => ({ ...p, tag: undefined }))}>×</button>
              </span>
            )}
            {filters.archived === "true" && (
              <span className="fchip">
                Archived
                <button type="button" aria-label="Remove archived filter" onClick={() => setFilters((p) => ({ ...p, archived: "false" }))}>×</button>
              </span>
            )}
            <button type="button" className="link-mono" onClick={clearFilters}>Clear all</button>
          </div>
        )}
      </div>

      {/* KPI strip */}
      <div className="kpi-strip">
        <BoKpiMini label="Active (in stock)" value={summary?.kpis?.active_products ?? "—"} />
        <BoKpiMini label="Out of stock" value={summary?.kpis?.out_of_stock ?? "—"} warn />
        <BoKpiMini label="Published" value={summary?.kpis?.published ?? "—"} />
        <BoKpiMini label={`Products sold · ${rangeLabel}`} value={(summary?.kpis?.products_sold ?? 0).toLocaleString()} />
        <BoKpiMini label={`Units sold · ${rangeLabel}`} value={(summary?.kpis?.units_sold ?? 0).toLocaleString()} />
        <BoKpiMini
          label={`Revenue · ${rangeLabel}`}
          value={summary?.kpis?.revenue_cents != null ? formatCents(summary.kpis.revenue_cents) : "—"}
        />
        <BoKpiMini
          label="Low stock"
          value={summary?.kpis?.low_stock_count ?? "—"}
          action={
            <Link href="/bo/inventory/levels?low_stock=1" className="link">
              View in Inventory →
            </Link>
          }
        />
      </div>

      {/* Top products */}
      <div className="grid" style={{ marginBottom: 16 }}>
        <Card className="col-6">
          <CardHeader>
            <div>
              <CardTitle>Top Products by Revenue</CardTitle>
              <div className="card-sub">Last {rangeLabel}</div>
            </div>
          </CardHeader>
          <div className="rank">
            {(summary?.top_by_revenue ?? []).slice(0, 5).map((p) => (
              <div key={p.product_id} className="rank-row">
                <div className="rank-name">{p.product_name}</div>
                <div className="rank-val">{formatCents(p.revenue_cents)}</div>
              </div>
            ))}
            {(!summary?.top_by_revenue || summary.top_by_revenue.length === 0) && (
              <p className="sec-note">No sales data in this period</p>
            )}
          </div>
        </Card>
        <Card className="col-6">
          <CardHeader>
            <div>
              <CardTitle>Top Products by Units Sold</CardTitle>
              <div className="card-sub">Last {rangeLabel}</div>
            </div>
          </CardHeader>
          <div className="rank">
            {(summary?.top_by_units ?? []).slice(0, 5).map((p) => (
              <div key={p.product_id} className="rank-row">
                <div className="rank-name">{p.product_name}</div>
                <div className="rank-val">{p.units.toLocaleString()} units</div>
              </div>
            ))}
            {(!summary?.top_by_units || summary.top_by_units.length === 0) && (
              <p className="sec-note">No sales data in this period</p>
            )}
          </div>
        </Card>
      </div>

      {/* New products over time */}
      <Card style={{ marginBottom: 16 }}>
        <CardHeader>
          <div>
            <CardTitle>New Products Over Time</CardTitle>
            <div className="card-sub">Daily · {rangeLabel}</div>
          </div>
        </CardHeader>
        {chartData ? (
          <svg
            viewBox={`0 0 ${chartData.width} ${chartData.height}`}
            preserveAspectRatio="none"
            style={{ width: "100%", height: 190 }}
          >
            <g stroke="#eef1f4" strokeWidth="1">
              <line x1="0" y1="45" x2={chartData.width} y2="45" />
              <line x1="0" y1="95" x2={chartData.width} y2="95" />
              <line x1="0" y1="145" x2={chartData.width} y2="145" />
            </g>
            <polyline
              points={chartData.line}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <div style={{ padding: "40px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>
            No new products in this period
          </div>
        )}
      </Card>

      {/* Bulk action bar */}
      {someSelected && (
        <div className="bulkbar">
          <span className="lbl">{selectedIds.size} product{selectedIds.size !== 1 ? "s" : ""} selected</span>
          <div className="acts">
            <PermissionGuard permission="bo.manage_products">
              <Button variant="ghost" size="sm" disabled={bulkBusy} onClick={() => handleBulkAction("publish")}>
                Publish
              </Button>
              <Button variant="ghost" size="sm" disabled={bulkBusy} onClick={() => handleBulkAction("unpublish")}>
                Unpublish
              </Button>
              <Button variant="ghost" size="sm" disabled={bulkBusy} onClick={() => handleBulkAction("archive")}>
                Archive
              </Button>
            </PermissionGuard>
            <Button variant="ghost" size="sm" onClick={handleExportSelectedCsv}>
              <Download strokeWidth={1.9} />
              Export selected
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Products table */}
      <div className="table-card">
        <div className="table-head">
          <div className="t">
            Products <span>({totalCount.toLocaleString()})</span>
          </div>
        </div>

        {isLoading ? (
          <div style={{ padding: "48px 16px", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>
            Loading…
          </div>
        ) : error ? (
          <div style={{ padding: "48px 16px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <p className="msg-err">Failed to load products</p>
            <Button variant="ghost" size="sm" onClick={() => { fetchProducts(); fetchSummary(); }}>Try again</Button>
          </div>
        ) : products.length === 0 ? (
          <div style={{ padding: "24px 16px" }}>
            <EmptyState
              icon={PackageOpen}
              title={hasActiveFilters ? "No products match your filters" : "No products yet"}
              description={hasActiveFilters ? "Try clearing some filters to see more results." : undefined}
              action={
                hasActiveFilters ? (
                  <button type="button" onClick={clearFilters} className="link-mono">Clear all filters</button>
                ) : (
                  <PermissionGuard permission="bo.manage_products">
                    <Button variant="primary" size="sm" onClick={openCreate}>
                      <Plus strokeWidth={2.1} />
                      Create your first product
                    </Button>
                  </PermissionGuard>
                )
              }
            />
          </div>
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
                        checked={allOnPageSelected}
                        onChange={toggleAll}
                        aria-label="Select all"
                      />
                    </th>
                    <th style={{ width: 56 }}>Image</th>
                    <th>Name</th>
                    <th style={{ width: 130 }}>SKU</th>
                    <th className="r" style={{ width: 90 }}>Price</th>
                    <th className="c" style={{ width: 90 }}>Published</th>
                    <th className="c" style={{ width: 80 }}>Limited</th>
                    <th style={{ width: 110 }}>Status</th>
                    <th className="r" style={{ width: 80 }}>Units</th>
                    <th className="r" style={{ width: 100 }}>Revenue</th>
                    <th style={{ width: 100 }}>Updated</th>
                    <th className="c" style={{ width: 70 }}>Links</th>
                  </tr>
                </THead>
                <TBody>
                  {products.map((product) => (
                    <TR
                      key={product.id}
                      onClick={() => openEdit(product.id)}
                      selected={selectedIds.has(product.id)}
                    >
                      <TD>
                        <div onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            className="cbx"
                            checked={selectedIds.has(product.id)}
                            onChange={() => toggleOne(product.id)}
                            aria-label={`Select ${product.name}`}
                          />
                        </div>
                      </TD>
                      <TD>
                        <div className="thumb">
                          {product.primary_image_url ? (
                            <Image
                              src={mediaUrl(product.primary_image_url)}
                              alt=""
                              width={38}
                              height={38}
                              style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 8 }}
                            />
                          ) : (
                            <ImageIcon strokeWidth={1.6} aria-hidden />
                          )}
                        </div>
                      </TD>
                      <TD className="cell-strong">{product.name}</TD>
                      <TD className="cell-mono">{product.sku || "—"}</TD>
                      <TD align="right">{formatCents(product.price_cents)}</TD>
                      <TD align="center">
                        <ToggleSwitch
                          checked={product.is_published}
                          disabled={product.is_archived || !canManageProducts}
                          busy={!!saving[`${product.id}:is_published`]}
                          onChange={() => handleToggle(product.id, "is_published", product.is_published)}
                        />
                      </TD>
                      <TD align="center">
                        <ToggleSwitch
                          checked={product.is_limited_drop}
                          disabled={!canManageProducts}
                          busy={!!saving[`${product.id}:is_limited_drop`]}
                          onChange={() => handleToggle(product.id, "is_limited_drop", product.is_limited_drop)}
                        />
                      </TD>
                      <TD>
                        <StatusPill tone={statusTone(product)}>
                          {statusLabel(product)}
                        </StatusPill>
                      </TD>
                      <TD align="right">{product.units_sold ?? "—"}</TD>
                      <TD align="right" className="cell-strong">
                        {product.revenue_cents != null ? formatCents(product.revenue_cents) : "—"}
                      </TD>
                      <TD subtle>
                        {new Date(product.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </TD>
                      <TD align="center">
                        <div className="rowicon-btn" onClick={(e) => e.stopPropagation()}>
                          {product.is_published && (
                            <a
                              href={`${storefrontBaseUrl()}/products/${product.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="linkbtn"
                              title="Storefront"
                            >
                              <ExternalLink strokeWidth={1.9} />
                            </a>
                          )}
                          <Link
                            href={`/bo/inventory/levels?q=${encodeURIComponent(product.sku || product.name)}`}
                            className="linkbtn"
                            title="View in Inventory"
                          >
                            <Package strokeWidth={1.9} />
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
                Page <b>{page}</b> of <b>{numPages}</b> · <b>{totalCount.toLocaleString()}</b> product{totalCount !== 1 ? "s" : ""}
              </div>
              <div className="btns">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={!hasPrevious}
                  style={!hasPrevious ? { opacity: 0.5 } : undefined}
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
        Row click opens the product editor · toggles set Published / Limited inline
      </div>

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
