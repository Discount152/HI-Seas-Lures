"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { PaginatedResponse, Product } from "@/lib/api";
import { fetchProducts } from "@/lib/api";
import ProductCard from "@/components/ProductCard";

export type ShopPreset = "default" | "new_arrivals" | "best_sellers_14d";

const SHAPES = [
  { slug: "curly_tail_grub", name: "Curly Tail Grub", tagline: "Finesse action that just works.", tags: ["Perch", "Zander", "All-round"] },
  { slug: "bloodworm", name: "Bloodworm", tagline: "Bites when nothing else does.", tags: ["Perch", "Zander", "Finesse"] },
  { slug: "silverfish", name: "Silverfish", tagline: "When they want baitfish.", tags: ["Perch", "Pike", "Zander"] },
  { slug: "shrimp", name: "Shrimp", tagline: "Bottom bites, anywhere.", tags: ["Salt", "Canal", "Harbor"] },
  { slug: "paddletail", name: "Paddletail", tagline: "Cover water fast.", tags: ["Pike", "Zander", "Salt"] },
  { slug: "crab", name: "Crab", tagline: "Structure candy.", tags: ["Pike", "Salt", "Brackish"] },
];

type Props = {
  preset: ShopPreset;
};

function buildParams(
  preset: ShopPreset,
  shapeFilter: string,
  page: number
): Record<string, string> {
  const params: Record<string, string> = {};
  if (preset === "default" && shapeFilter) params.shape = shapeFilter;
  if (preset === "new_arrivals") params.sort = "new_arrivals";
  if (preset === "best_sellers_14d") params.sort = "best_sellers_14d";
  if (page > 1) params.page = String(page);
  return params;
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
  const shapeFilter = preset === "default" ? (searchParams.get("shape") || "") : "";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);

  const [data, setData] = useState<PaginatedResponse<Product> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = buildParams(preset, shapeFilter, page);
    fetchProducts(params)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [preset, shapeFilter, page]);

  const products = data?.results ?? [];
  const numPages = data?.num_pages ?? 1;
  const currentPage = data?.page ?? 1;
  const bestSellersHasSales = data?.best_sellers_has_sales;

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

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
        {presetBadge && clearHref && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500">{presetBadge}</span>
            <Link href={clearHref} className="text-xs text-slate-500 hover:text-slate-900 underline">
              Clear
            </Link>
          </div>
        )}
      </div>

      {/* Shape filter cards */}
      {preset === "default" && (
        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {SHAPES.map((s) => (
            <Link
              key={s.slug}
              id={`shape-${s.slug}`}
              href={`/shop?shape=${s.slug}`}
              className={`block rounded-2xl border bg-white p-3 transition hover:translate-y-[-2px] hover:shadow-[var(--shadow-soft)] scroll-mt-24 ${
                shapeFilter === s.slug
                  ? "ring-2 ring-slate-400 border-slate-300"
                  : "border-slate-200/70"
              }`}
            >
              <div className="flex h-20 items-center justify-center rounded-xl border border-slate-200/70 bg-slate-100">
                <svg
                  className="h-10 w-10 text-slate-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1}
                >
                  <path d="M12 2L2 7l10 5 10-5-10-5z" />
                  <path d="M2 17l10 5 10-5" />
                </svg>
              </div>
              <div className="mt-2">
                <div className="text-sm font-medium text-slate-900">{s.name}</div>
                <div className="text-slate-500 mt-0.5 text-xs">{s.tagline}</div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {preset === "default" && shapeFilter && (
        <div className="mb-4 flex items-center gap-2">
          <span className="text-slate-500 text-sm">Filtered by shape:</span>
          <span className="text-sm font-medium text-slate-900">
            {SHAPES.find((s) => s.slug === shapeFilter)?.name || shapeFilter}
          </span>
          <Link href="/shop" className="text-slate-500 ml-2 text-xs underline hover:text-slate-900">
            Clear filter
          </Link>
        </div>
      )}

      {preset === "best_sellers_14d" && bestSellersHasSales === false && (
        <p className="mb-4 text-sm text-slate-500">
          No paid orders in the last 14 days. Showing full catalog by date added.
        </p>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
        </div>
      ) : products.length === 0 ? (
        <p className="text-slate-500 py-20 text-center">No products found.</p>
      ) : (
        <>
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {numPages > 1 && (
            <nav className="flex justify-center gap-2" aria-label="Pagination">
              {currentPage > 1 && (
                <Link
                  href={buildPageHref(preset, shapeFilter, currentPage - 1)}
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
                  href={buildPageHref(preset, shapeFilter, currentPage + 1)}
                  className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Next
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </>
  );
}

function buildPageHref(preset: ShopPreset, shapeFilter: string, page: number): string {
  if (preset === "default") {
    const params = new URLSearchParams();
    if (shapeFilter) params.set("shape", shapeFilter);
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    return qs ? `/shop?${qs}` : "/shop";
  }
  if (preset === "new_arrivals") {
    return page > 1 ? `/shop/new?page=${page}` : "/shop/new";
  }
  if (preset === "best_sellers_14d") {
    return page > 1 ? `/shop/best-sellers?page=${page}` : "/shop/best-sellers";
  }
  return "/shop";
}
