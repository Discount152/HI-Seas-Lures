"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, Heart, ImageIcon, Plus } from "lucide-react";
import type { Product } from "@/lib/api";
import { isOutOfStock } from "@/lib/api";
import { ProductImage } from "@/components/ProductImage";
import { useCart } from "@/hooks/useCart";
import { useCopy } from "@/hooks/useCopy";
import { useWishlistContext } from "@/contexts/WishlistContext";

type Props = {
  products: Product[];
};

export default function FeaturedProducts({ products }: Props) {
  const topProducts = products.slice(0, 4);
  const eyebrow = useCopy("home.top_sellers.eyebrow", "Tried & true");
  const heading = useCopy("home.top_sellers.heading", "This season's top sellers");
  const cta = useCopy("home.top_sellers.cta", "Shop all");

  if (topProducts.length === 0) return null;

  return (
    <section className="bg-white px-6 py-12 sm:py-16 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-3 text-[0.68rem] font-bold uppercase tracking-[0.34em] text-[var(--muted)]">
              <span className="h-2 w-8 text-[var(--teal)]">
                <svg viewBox="0 0 60 10" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M0 5c8 0 8-4 16-4s8 4 16 4 8-4 16-4 8 4 12 4" />
                </svg>
              </span>
              {eyebrow}
            </p>
            <h2 className="hs-display mt-3 text-3xl font-medium tracking-normal text-[var(--ink)] sm:text-4xl">
              {heading}
            </h2>
          </div>
          <Link href="/shop" className="text-sm font-bold text-[var(--sea-900)] hover:text-[var(--teal-ink)]">
            {cta} <span aria-hidden>-&gt;</span>
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {topProducts.map((product, index) => (
            <HomeProductCard key={product.id} product={product} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}

function HomeProductCard({ product, index }: { product: Product; index: number }) {
  const wishlist = useWishlistContext();
  const { addToCart } = useCart();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const outOfStock = isOutOfStock(product);
  const limitedLabel = useCopy("home.product.limited_badge", "Limited");
  const newLabel = useCopy("home.product.badge_new", "New");
  const soldLabel = useCopy("home.product.badge_sold", "Sold out");
  const addLabel = useCopy("home.product.add", "Add");
  const addingLabel = useCopy("home.product.adding", "Adding...");
  const inStockLabel = useCopy("home.product.in_stock", "In stock");
  const outOfStockLabel = useCopy("home.product.out_of_stock", "Out of stock");
  const inWishlist = wishlist?.isInWishlist(product.id) ?? false;

  const badge = outOfStock
    ? { label: soldLabel, className: "bg-[rgba(14,43,54,0.78)] text-white" }
    : product.is_limited_drop
      ? { label: limitedLabel, className: "bg-[var(--spark)] text-white" }
      : index === 2
        ? { label: newLabel, className: "bg-[var(--teal)] text-[var(--sea-950)]" }
        : null;

  async function handleQuickAdd() {
    if (outOfStock || adding) return;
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
    <article className="group overflow-hidden rounded-[22px] border border-[var(--line)] bg-white shadow-[var(--shadow-hi)] transition duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-hi-lg)]">
      <div className="relative aspect-square overflow-hidden bg-[linear-gradient(150deg,var(--sea-950),var(--sea-800)_55%,var(--teal-ink))]">
        {product.image_url ? (
          <Link href={`/products/${product.slug}`} className="block h-full w-full">
            <ProductImage
              src={product.image_url}
              alt={product.name}
              fill
              className="object-cover transition duration-500 group-hover:scale-105"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            />
          </Link>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-white/18">
            <ImageIcon className="h-16 w-16" strokeWidth={1.1} />
          </div>
        )}

        {badge && (
          <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-[0.65rem] font-extrabold uppercase tracking-wide ${badge.className}`}>
            {badge.label}
          </span>
        )}

        {wishlist?.isAuthenticated ? (
          <button
            type="button"
            onClick={() => wishlist.toggle(product.id)}
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/92 text-[var(--muted)] shadow-sm backdrop-blur transition hover:text-[var(--spark)]"
            aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
          >
            <Heart className={inWishlist ? "h-4 w-4 fill-[var(--spark)] text-[var(--spark)]" : "h-4 w-4"} strokeWidth={1.8} />
          </button>
        ) : (
          <Link
            href="/account/login"
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/92 text-[var(--muted)] shadow-sm backdrop-blur transition hover:text-[var(--spark)]"
            aria-label="Sign in to save this product"
          >
            <Heart className="h-4 w-4" strokeWidth={1.8} />
          </Link>
        )}
      </div>

      <div className="p-5">
        <Link href={`/products/${product.slug}`} className="block text-base font-bold text-[var(--ink)] hover:text-[var(--teal-ink)]">
          {product.name}
        </Link>
        <div className="mt-2 flex items-center gap-2 text-xs font-medium text-[var(--muted)]">
          <span className={outOfStock ? "h-2 w-2 rounded-full bg-slate-400" : "h-2 w-2 rounded-full bg-emerald-500"} />
          {outOfStock ? outOfStockLabel : inStockLabel}
        </div>
        {error && <p className="mt-2 text-xs font-medium text-red-600">{error}</p>}
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-lg font-extrabold tabular-nums text-[var(--ink)]">{product.price_formatted}</div>
            {product.wholesale_price_formatted && (
              <div className="text-xs font-bold text-[var(--spark)]">Save now</div>
            )}
          </div>
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={outOfStock || adding}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--sea-900)] text-white transition hover:bg-[var(--teal-ink)] disabled:bg-slate-200 disabled:text-slate-500"
            aria-label={outOfStock ? outOfStockLabel : adding ? addingLabel : `${addLabel} ${product.name}`}
          >
            {outOfStock ? <Bell className="h-5 w-5" strokeWidth={1.8} /> : <Plus className="h-5 w-5" strokeWidth={2} />}
          </button>
        </div>
      </div>
    </article>
  );
}
