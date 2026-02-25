"use client";

import { useState } from "react";
import Link from "next/link";
import type { Product } from "@/lib/api";
import { isOutOfStock } from "@/lib/api";
import { ProductImage } from "@/components/ProductImage";
import { useCart } from "@/hooks/useCart";
import { useCopy } from "@/hooks/useCopy";
import { OutOfStockBadge, LimitedBadge } from "@/components/ProductBadges";

type Props = {
  products: Product[];
};

export default function FeaturedProducts({ products }: Props) {
  const topProducts = products.slice(0, 3);
  const eyebrow = useCopy("home.top_sellers.eyebrow", "Top sellers");
  const heading = useCopy(
    "home.top_sellers.heading",
    "Proven fish-catchers for northern waters"
  );
  const body = useCopy(
    "home.top_sellers.body",
    "These patterns lead the pack for perch, zander, and pike. Each bait ships tuned, scented, and ready to hunt."
  );
  const cta = useCopy("home.top_sellers.cta", "View full catalog");

  if (topProducts.length === 0) {
    return null;
  }

  return (
    <section className="bg-white py-16">
      <div className="flex flex-col gap-6 px-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-[0.4em] text-slate-500">
            {eyebrow}
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold text-slate-900">
            {heading}
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            {body}
          </p>
        </div>
        <Link
          href="/shop"
          className="inline-flex items-center justify-center rounded-full border border-slate-300 px-6 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
        >
          {cta}
        </Link>
      </div>

      <div className="mt-10 grid gap-6 px-6 sm:grid-cols-2 lg:grid-cols-3">
        {topProducts.map((product) => (
          <ProductHighlightCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}

function ProductHighlightCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const outOfStock = isOutOfStock(product);
  const fallbackDescription = useCopy("home.product.fallback_description", "High performance soft plastic bait.");
  const viewLabel = useCopy("home.product.view", "View");
  const addLabel = useCopy("home.product.add", "Add");
  const addingLabel = useCopy("home.product.adding", "Adding…");

  async function handleAddToCart() {
    setError(null);
    try {
      setAdding(true);
      await addToCart(product.id, 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add to cart");
    } finally {
      setAdding(false);
    }
  }

  return (
    <article className="group h-full rounded-3xl border border-slate-200/70 bg-white shadow-[0_25px_60px_-35px_rgba(15,23,42,0.45)] transition-all hover:-translate-y-1 hover:shadow-[0_35px_65px_-25px_rgba(15,23,42,0.5)]">
      <div className="relative overflow-hidden rounded-t-3xl h-56 flex items-center justify-center bg-slate-100">
        {product.image_url ? (
          <ProductImage
            src={product.image_url}
            alt={product.name}
            fill
            className="object-cover transition duration-500 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        ) : (
          <svg className="h-12 w-12 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        )}
        <div className="absolute left-4 top-4 z-10 flex flex-col gap-1.5">
          {outOfStock && <OutOfStockBadge />}
          {product.is_limited_drop && <LimitedBadge />}
        </div>
      </div>

      <div className="flex flex-col gap-4 px-6 py-6">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-slate-900 line-clamp-2">
            {product.name}
          </h3>
          <p className="text-sm text-slate-500 line-clamp-3">
            {product.description || fallbackDescription}
          </p>
        </div>

        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between gap-4">
          <span className="text-lg font-semibold text-slate-900">
            {product.price_formatted}
          </span>
          <div className="flex gap-2">
            <Link
              href={`/products/${product.slug}`}
              className="inline-flex items-center justify-center rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
            >
              {viewLabel}
            </Link>
            <button
              onClick={handleAddToCart}
              disabled={adding}
              className="inline-flex items-center justify-center rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:opacity-60"
            >
              {adding ? addingLabel : addLabel}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
