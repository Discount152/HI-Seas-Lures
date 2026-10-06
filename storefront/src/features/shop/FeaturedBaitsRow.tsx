"use client";

import { useEffect, useMemo, useState } from "react";
import type { Product } from "@/lib/api";
import { fetchHome } from "@/lib/api";
import ProductCard from "@/components/ProductCard";

function pickFeatured(home: {
  highlights_new: Product[];
  highlights_best_sellers: Product[];
  featured: Product[];
}): Product[] {
  const seen = new Set<number>();
  const out: Product[] = [];

  const add = (list: Product[]) => {
    for (const p of list) {
      if (out.length >= 6) return;
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      out.push(p);
    }
  };

  add(home.highlights_new ?? []);
  add(home.featured ?? []);
  add(home.highlights_best_sellers ?? []);

  return out;
}

export default function FeaturedBaitsRow() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHome()
      .then((home) => setProducts(pickFeatured(home)))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const stableProducts = useMemo(() => products, [products]);

  if (loading) {
    return (
      <section className="mb-10">
        <h2 className="text-xl font-semibold text-slate-900 mb-4">Featured baits</h2>
        <div className="flex justify-center py-8">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
        </div>
      </section>
    );
  }

  if (stableProducts.length === 0) return null;

  return (
    <section className="mb-10">
      <h2 className="text-xl font-semibold text-slate-900 mb-4">Featured baits</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
        {stableProducts.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
