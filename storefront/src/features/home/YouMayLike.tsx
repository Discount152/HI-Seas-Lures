"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/api";
import { fetchRecommendations } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import { useCopy } from "@/hooks/useCopy";

type Props = {
  /** Optional: show related to this product (e.g. on PDP or cart). */
  productId?: number;
  slug?: string;
};

export default function YouMayLike({ productId, slug }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const heading = useCopy("personalization.you_may_like.heading", "You may also like");
  const subheading = useCopy("personalization.you_may_like.subheading", "Hand-picked for you");

  useEffect(() => {
    setLoading(true);
    fetchRecommendations(
      productId != null ? { productId, limit: 8 } : slug ? { slug, limit: 8 } : { limit: 8 }
    )
      .then((data) => setProducts(data.results ?? []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [productId, slug]);

  if (loading || products.length === 0) {
    return null;
  }

  return (
    <section className="bg-slate-50/80 py-12 md:py-16">
      <div className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 sm:px-6">
        <p className="text-xs uppercase tracking-[0.4em] text-slate-500">{subheading}</p>
        <h2 className="mt-1 text-2xl font-semibold text-slate-900 md:text-3xl">{heading}</h2>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
