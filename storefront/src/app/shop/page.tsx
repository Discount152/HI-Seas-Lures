"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { Product, PaginatedResponse } from "@/lib/api";
import { fetchProducts } from "@/lib/api";
import ProductCard from "@/components/ProductCard";

const SHAPES = [
  { slug: "curly_tail_grub", name: "Curly Tail Grub", tagline: "Finesse action that just works.", tags: ["Perch", "Zander", "All-round"] },
  { slug: "bloodworm", name: "Bloodworm", tagline: "Bites when nothing else does.", tags: ["Perch", "Zander", "Finesse"] },
  { slug: "silverfish", name: "Silverfish", tagline: "When they want baitfish.", tags: ["Perch", "Pike", "Zander"] },
  { slug: "shrimp", name: "Shrimp", tagline: "Bottom bites, anywhere.", tags: ["Salt", "Canal", "Harbor"] },
  { slug: "paddletail", name: "Paddletail", tagline: "Cover water fast.", tags: ["Pike", "Zander", "Salt"] },
  { slug: "crab", name: "Crab", tagline: "Structure candy.", tags: ["Pike", "Salt", "Brackish"] },
];

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" /></div>}>
      <ShopContent />
    </Suspense>
  );
}

function ShopContent() {
  const searchParams = useSearchParams();
  const shapeFilter = searchParams.get("shape") || "";
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (shapeFilter) params.shape = shapeFilter;
    fetchProducts(params)
      .then((data) => setProducts(data.results))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [shapeFilter]);

  return (
    <>
      <h1 className="text-2xl font-semibold mb-6">All Baits</h1>

      {/* Shape cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {SHAPES.map((s) => (
          <Link
            key={s.slug}
            id={`shape-${s.slug}`}
            href={`/shop?shape=${s.slug}`}
            className={`card rounded-2xl p-3 hover:translate-y-[-2px] transition block scroll-mt-24 ${
              shapeFilter === s.slug ? "ring-2 ring-white/40" : ""
            }`}
          >
            <div className="rounded-xl h-20 bg-white/5 border border-white/10 flex items-center justify-center">
              <svg className="w-10 h-10 muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1}>
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
              </svg>
            </div>
            <div className="mt-2">
              <div className="font-medium text-sm">{s.name}</div>
              <div className="muted text-xs mt-0.5">{s.tagline}</div>
            </div>
          </Link>
        ))}
      </div>

      {shapeFilter && (
        <div className="mb-4 flex items-center gap-2">
          <span className="text-sm muted">Filtered by shape:</span>
          <span className="text-sm font-medium">{SHAPES.find((s) => s.slug === shapeFilter)?.name || shapeFilter}</span>
          <Link href="/shop" className="text-xs muted hover:text-white underline ml-2">
            Clear filter
          </Link>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
        </div>
      ) : products.length === 0 ? (
        <p className="muted text-center py-20">No products found.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </>
  );
}
