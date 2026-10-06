"use client";

import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { listProducts, type ProductListItem } from "@/lib/products";
import { STOREFRONT_CATEGORIES } from "@/lib/storefront-categories";
import { cn } from "@/lib/cn";

type ProductSelectorProps = {
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  categorySlugFilter?: string | null;
  showCategoryFilter?: boolean;
  placeholder?: string;
  className?: string;
};

export function ProductSelector({
  selectedIds,
  onChange,
  categorySlugFilter: initialCategoryFilter,
  showCategoryFilter = true,
  placeholder = "Search products by name or SKU…",
  className,
}: ProductSelectorProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategoryFilter ?? "all");
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      const { data } = await listProducts({
        q: search || undefined,
        category_slug: categoryFilter !== "all" ? categoryFilter : undefined,
        page: 1,
        page_size: 20,
        is_published: "true",
      });
      setLoading(false);
      if (data) setProducts(data.results);
    }, 300);
    return () => clearTimeout(t);
  }, [search, categoryFilter]);

  const toggleProduct = (id: number) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const selectAllInView = () => {
    const ids = new Set(selectedIds);
    products.forEach((p) => ids.add(p.id));
    onChange([...ids]);
  };

  const clearInView = () => {
    const viewIds = new Set(products.map((p) => p.id));
    onChange(selectedIds.filter((id) => !viewIds.has(id)));
  };

  return (
    <div className={cn("border border-gray-200 rounded-lg bg-white", className)}>
      <div className="grid grid-cols-1 md:grid-cols-[140px_1fr] gap-3 p-3">
        {showCategoryFilter && (
          <div className="space-y-1">
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">Categories</div>
            <div className="space-y-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="cat"
                  checked={categoryFilter === "all"}
                  onChange={() => setCategoryFilter("all")}
                  className="rounded"
                />
                <span className="text-sm">All</span>
              </label>
              {STOREFRONT_CATEGORIES.map((c) => (
                <label key={c.slug} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="cat"
                    checked={categoryFilter === c.slug}
                    onChange={() => setCategoryFilter(c.slug)}
                    className="rounded"
                  />
                  <span className="text-sm">{c.name}</span>
                </label>
              ))}
            </div>
          </div>
        )}
        <div className="space-y-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={placeholder}
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={selectAllInView}
              className="text-indigo-600 hover:text-indigo-800 hover:underline"
            >
              Select all in view
            </button>
            <span className="text-gray-400">|</span>
            <button
              type="button"
              onClick={clearInView}
              className="text-indigo-600 hover:text-indigo-800 hover:underline"
            >
              Clear in view
            </button>
          </div>
          <div className="border border-gray-200 rounded-md max-h-48 overflow-y-auto bg-gray-50">
            {loading ? (
              <div className="py-8 text-center text-sm text-gray-500">Loading…</div>
            ) : products.length === 0 ? (
              <div className="py-8 text-center text-sm text-gray-500">No products in this category</div>
            ) : (
              <div className="divide-y divide-gray-200">
                {products.map((p) => (
                  <label
                    key={p.id}
                    className="flex items-center gap-3 px-3 py-2 hover:bg-gray-100 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(p.id)}
                      onChange={() => toggleProduct(p.id)}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm truncate flex-1">{p.name}</span>
                    {p.sku && <span className="text-xs text-gray-500 shrink-0">{p.sku}</span>}
                  </label>
                ))}
              </div>
            )}
          </div>
          <div className="text-xs text-gray-500">
            {selectedIds.length} product(s) selected
          </div>
        </div>
      </div>
    </div>
  );
}
