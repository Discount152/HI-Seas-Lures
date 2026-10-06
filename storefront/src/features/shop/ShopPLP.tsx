"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { PaginatedResponse, Product, TagsByCategory } from "@/lib/api";
import { fetchProducts, fetchTags } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import ShopSidebar, { type FilterParams } from "./ShopSidebar";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useCopy } from "@/hooks/useCopy";
import { Filter } from "lucide-react";

export type ShopPreset = "default" | "new_arrivals" | "best_sellers_14d";

const SORT_OPTIONS = [
  { value: "best_sellers_14d", label: "Best Selling" },
  { value: "new_arrivals", label: "Newest" },
  { value: "price_asc", label: "Price (low to high)" },
  { value: "price_desc", label: "Price (high to low)" },
  { value: "name", label: "A–Z" },
] as const;

type Props = {
  preset: ShopPreset;
};

function parseFilterParams(searchParams: URLSearchParams): FilterParams & { sort: string; page: number } {
  const sort = searchParams.get("sort")?.trim() || "best_sellers_14d";
  const speciesStr = searchParams.get("species")?.trim() || "";
  const depthStr = searchParams.get("depth_current")?.trim() || "";
  return {
    shape: searchParams.get("shape")?.trim() || "",
    water_type: searchParams.get("water_type")?.trim() || "",
    species: speciesStr ? speciesStr.split(",").map((s) => s.trim()).filter(Boolean) : [],
    depth_current: depthStr ? depthStr.split(",").map((s) => s.trim()).filter(Boolean) : [],
    sort,
    page: Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1),
  };
}

function buildParams(
  preset: ShopPreset,
  filter: FilterParams & { sort: string; page: number }
): Record<string, string> {
  const params: Record<string, string> = {};
  if (preset === "default") {
    if (filter.shape) params.shape = filter.shape;
    if (filter.water_type) params.water_type = filter.water_type;
    if (filter.species.length) params.species = filter.species.join(",");
    if (filter.depth_current.length) params.depth_current = filter.depth_current.join(",");
    params.sort = filter.sort;
  } else if (preset === "new_arrivals") {
    params.sort = "new_arrivals";
  } else if (preset === "best_sellers_14d") {
    params.sort = "best_sellers_14d";
  }
  if (filter.page > 1) params.page = String(filter.page);
  return params;
}

function buildPageHref(
  preset: ShopPreset,
  filter: FilterParams & { sort: string; page: number }
): string {
  if (preset !== "default") {
    const base = preset === "new_arrivals" ? "/shop/new" : "/shop/best-sellers";
    return filter.page > 1 ? `${base}?page=${filter.page}` : base;
  }
  const params = new URLSearchParams();
  if (filter.shape) params.set("shape", filter.shape);
  if (filter.water_type) params.set("water_type", filter.water_type);
  if (filter.species.length) params.set("species", filter.species.join(","));
  if (filter.depth_current.length) params.set("depth_current", filter.depth_current.join(","));
  if (filter.sort && filter.sort !== "best_sellers_14d") params.set("sort", filter.sort);
  if (filter.page > 1) params.set("page", String(filter.page));
  const qs = params.toString();
  return qs ? `/shop?${qs}` : "/shop";
}

export default function ShopPLP({ preset }: Props) {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
        </div>
      }
    >
      <ShopPLPContent preset={preset} />
    </Suspense>
  );
}

function ShopPLPContent({ preset }: Props) {
  const searchParams = useSearchParams();
  const filter = parseFilterParams(searchParams);
  const currencyCtx = useCurrency();

  const emptyTitleDefault =
    preset === "new_arrivals" ? "No new arrivals yet" : "No baits in the shop right now";
  const emptyBodyDefault =
    preset === "new_arrivals"
      ? "Fresh pours from the last seven days will show up here when they're published."
      : "Check back soon — new pours land here when they're ready.";
  const emptyTitle = useCopy(
    preset === "new_arrivals" ? "shop.new.empty.title" : "shop.empty.title",
    emptyTitleDefault
  );
  const emptyBody = useCopy(
    preset === "new_arrivals" ? "shop.new.empty.body" : "shop.empty.body",
    emptyBodyDefault
  );
  const filteredTitle = useCopy("shop.empty.filtered_title", "No products match these filters");
  const filteredBody = useCopy(
    "shop.empty.filtered_body",
    "Try clearing a filter or browse the full catalog."
  );
  const lureFinderPrompt = useCopy("shop.empty.lure_finder_prompt", "Not sure what to throw?");
  const lureFinderBody = useCopy(
    "shop.empty.lure_finder_body",
    "Try the Lure Finder to match baits to your target and conditions."
  );
  const lureFinderCta = useCopy("shop.empty.lure_finder_cta", "Try the Lure Finder");
  const lureFinderUrl = useCopy("shop.empty.lure_finder_url", "/lure-finder");

  const [data, setData] = useState<PaginatedResponse<Product> | null>(null);
  const [tags, setTags] = useState<TagsByCategory | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    const params = buildParams(preset, filter);
    if (currencyCtx?.multiCurrencyEnabled && currencyCtx.currency) params.currency = currencyCtx.currency;
    fetchProducts(params)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, filter.shape, filter.water_type, filter.species.join(","), filter.depth_current.join(","), filter.sort, filter.page, currencyCtx?.currency]);

  useEffect(() => {
    if (preset === "default") {
      fetchTags()
        .then((r) => setTags(r.tags))
        .catch(console.error);
    }
  }, [preset]);

  const products = data?.results ?? [];
  const numPages = data?.num_pages ?? 1;
  const currentPage = data?.page ?? 1;
  const count = data?.count ?? 0;
  const bestSellersHasSales = (data as PaginatedResponse<Product> & { best_sellers_has_sales?: boolean })?.best_sellers_has_sales;

  const title =
    preset === "new_arrivals"
      ? "New Arrivals"
      : preset === "best_sellers_14d"
        ? "Best Sellers"
        : "All Baits";

  const presetBadge =
    preset === "new_arrivals"
      ? "New Arrivals"
      : preset === "best_sellers_14d"
        ? "Best Sellers – Last 14 days"
        : null;

  const clearHref = preset !== "default" ? "/shop" : null;

  const filterParams: FilterParams = {
    shape: filter.shape,
    water_type: filter.water_type,
    species: filter.species,
    depth_current: filter.depth_current,
  };

  const hasSidebar = preset === "default";
  const hasActiveFilters =
    preset === "default" &&
    Boolean(filter.shape || filter.water_type || filter.species.length || filter.depth_current.length);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-semibold text-slate-900">{title}</h2>
        {presetBadge && clearHref && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500">{presetBadge}</span>
            <Link href={clearHref} className="text-xs text-slate-500 hover:text-slate-900 underline">
              Clear
            </Link>
          </div>
        )}
      </div>

      {preset === "best_sellers_14d" && bestSellersHasSales === false && (
        <p className="mb-4 text-sm text-slate-500">
          No paid orders in the last 14 days. Showing full catalog by date added.
        </p>
      )}

      <div className="flex gap-8">
        {hasSidebar && (
          <>
            {/* Desktop sidebar */}
            <div className="hidden lg:block w-56 shrink-0">
              <ShopSidebar tags={tags} filterParams={filterParams} />
            </div>

            {/* Mobile filter button */}
            <div className="lg:hidden fixed bottom-4 left-4 z-30">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
              >
                <Filter size={18} />
                Filters
              </button>
            </div>

            {/* Mobile sidebar drawer */}
            {sidebarOpen && (
              <>
                <div
                  className="fixed inset-0 z-40 bg-black/50 lg:hidden"
                  onClick={() => setSidebarOpen(false)}
                  aria-hidden
                />
                <div className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] overflow-y-auto bg-white p-4 shadow-xl lg:hidden">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-lg font-semibold text-slate-900">Filters</h2>
                    <button
                      type="button"
                      onClick={() => setSidebarOpen(false)}
                      className="text-slate-500 hover:text-slate-900 text-2xl leading-none"
                    >
                      &times;
                    </button>
                  </div>
                  <ShopSidebar tags={tags} filterParams={filterParams} onClose={() => setSidebarOpen(false)} />
                </div>
              </>
            )}
          </>
        )}

        <div className={`min-w-0 flex-1 ${hasSidebar ? "pb-20 lg:pb-0" : ""}`}>
          {/* Product count and sort */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-500">
              {loading ? "\u2026" : `${count} product${count === 1 ? "" : "s"}`}
            </p>
            {hasSidebar && (
              <div className="flex items-center gap-2">
                <label htmlFor="shop-sort" className="text-sm text-slate-500">
                  Sort:
                </label>
                <select
                  id="shop-sort"
                  value={filter.sort}
                  onChange={(e) => {
                    const next = { ...filter, sort: e.target.value, page: 1 };
                    window.location.href = buildPageHref(preset, next);
                  }}
                  className="rounded border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-900"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
            </div>
          ) : products.length === 0 ? (
            <div className="py-20 text-center">
              <h3 className="text-xl font-semibold text-slate-900">
                {hasActiveFilters ? filteredTitle : emptyTitle}
              </h3>
              <p className="mt-3 text-slate-600 max-w-md mx-auto">
                {hasActiveFilters ? filteredBody : emptyBody}
              </p>
              {hasActiveFilters ? (
                <Link
                  href="/shop"
                  className="inline-flex mt-6 text-sm font-medium text-slate-700 underline hover:text-slate-900"
                >
                  Clear filters
                </Link>
              ) : null}
              <div className="mx-auto mt-8 max-w-md rounded-[var(--radius-card)] border border-slate-200/70 bg-white px-6 py-5 text-left shadow-[var(--shadow-soft)]">
                <p className="text-sm font-semibold text-slate-900">{lureFinderPrompt}</p>
                <p className="mt-2 text-sm text-slate-600">{lureFinderBody}</p>
                <Link
                  href={lureFinderUrl}
                  className="mt-4 inline-flex text-sm font-medium text-slate-700 underline hover:text-slate-900"
                >
                  {lureFinderCta}
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {numPages > 1 && (
                <nav className="flex justify-center gap-2" aria-label="Pagination">
                  {currentPage > 1 && (
                    <Link
                      href={buildPageHref(preset, { ...filter, page: currentPage - 1 })}
                      className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      Previous
                    </Link>
                  )}
                  <span className="text-slate-500 flex items-center px-4 py-2 text-sm">
                    Page {currentPage} of {numPages}
                  </span>
                  {currentPage < numPages && (
                    <Link
                      href={buildPageHref(preset, { ...filter, page: currentPage + 1 })}
                      className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      Next
                    </Link>
                  )}
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
